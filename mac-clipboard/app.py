import rumps
import pyperclip
import threading
import time
import os
import subprocess

# Create a safe, hidden directory for application support
support_dir = os.path.expanduser("~/.mac_clipboard_app")
os.makedirs(support_dir, exist_ok=True)
rumps.application_support = lambda name: support_dir

class ClipboardApp(rumps.App):
    def __init__(self):
        super(ClipboardApp, self).__init__("MacClipboard", title="📋", quit_button=None)
        self.history = []
        self.max_items = 20
        self.last_clipboard = ""
        
        # Initial menu setup
        self.update_menu()

        # Start monitoring clipboard in a background thread
        self.monitor_thread = threading.Thread(target=self.monitor_clipboard, daemon=True)
        self.monitor_thread.start()

    def monitor_clipboard(self):
        while True:
            try:
                current_clipboard = pyperclip.paste()
                if current_clipboard and current_clipboard != self.last_clipboard:
                    if current_clipboard.strip(): 
                        if current_clipboard in self.history:
                            self.history.remove(current_clipboard)
                        self.history.insert(0, current_clipboard)
                        
                        if len(self.history) > self.max_items:
                            self.history = self.history[:self.max_items]
                            
                        self.last_clipboard = current_clipboard
                        self.update_menu()
            except Exception as e:
                print(f"Error reading clipboard: {e}")
            time.sleep(0.5)

    def update_menu(self):
        self.menu.clear()
        
        self.menu.add(rumps.MenuItem("🧹 清空历史", callback=self.clear_history))
        self.menu.add(rumps.separator)
        
        for text in self.history:
            display_text = text.replace('\n', ' ').replace('\r', '')
            if len(display_text) > 30:
                display_text = display_text[:27] + "..."
            
            # Ensure unique keys for rumps menu
            original_display = display_text
            suffix = 1
            while display_text in self.menu:
                display_text = f"{original_display} ({suffix})"
                suffix += 1
                
            item = rumps.MenuItem(display_text, callback=self.on_item_click)
            item.full_text = text
            self.menu.add(item)
            
        self.menu.add(rumps.separator)
        self.menu.add(rumps.MenuItem("❌ 退出程序", callback=rumps.quit_application))

    def on_item_click(self, sender):
        # 1. 复制到系统剪贴板
        pyperclip.copy(sender.full_text)
        self.last_clipboard = sender.full_text
        
        # 2. 移动到历史记录顶部
        if sender.full_text in self.history:
            self.history.remove(sender.full_text)
            self.history.insert(0, sender.full_text)
            self.update_menu()
            
        # 3. 弹出一个系统通知，告诉用户已经复制成功
        rumps.notification(
            title="MacClipboard",
            subtitle="已复制到剪贴板！",
            message="现在您可以直接使用 Cmd+V 粘贴了。"
        )

    def clear_history(self, sender):
        self.history.clear()
        self.update_menu()

if __name__ == "__main__":
    app = ClipboardApp()
    app.run()