import os
import re
import sys

try:
    from openpyxl import load_workbook, Workbook
    from openpyxl.styles import PatternFill
    from tqdm import tqdm
except ImportError:
    print("未检测到 openpyxl 或 tqdm，正在自动安装...")
    os.system(f"{sys.executable} -m pip install openpyxl tqdm")
    from openpyxl import load_workbook, Workbook
    from openpyxl.styles import PatternFill
    from tqdm import tqdm

def main():
    print("="*60)
    print("🚀 欢迎使用 AI 翻译错误排查工具 (支持大文件、进度条及错误提取)")
    print("="*60)
    
    # 获取文件路径
    if len(sys.argv) > 1:
        file_path = sys.argv[1]
    else:
        file_path = input("\n请把 Excel 文件拖拽到这里，然后按回车: ").strip()
        
    # 处理拖拽时可能产生的首尾多余引号、空格和转义斜杠
    file_path = file_path.strip()
    if (file_path.startswith("'") and file_path.endswith("'")) or \
       (file_path.startswith('"') and file_path.endswith('"')):
        file_path = file_path[1:-1].strip()
    # 针对 Mac 终端拖拽路径处理
    file_path = file_path.replace("\\ ", " ")

    if not os.path.exists(file_path):
        print(f"\n❌ 错误: 找不到文件 {file_path}")
        return

    if not file_path.lower().endswith(('.xlsx', '.xlsm', '.xltx', '.xltm')):
        print("\n❌ 错误: 请提供有效的 Excel 文件 (.xlsx 等)")
        return

    print(f"\n正在读取文件 (大文件可能需要几秒钟): {file_path}")
    try:
        wb = load_workbook(file_path)
    except Exception as e:
        print(f"\n❌ 读取 Excel 文件失败: {e}")
        return

    # 黄色高亮样式
    yellow_fill = PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid")
    
    # 匹配独立的 Al (区分大小写)
    pattern = re.compile(r'(?<![a-zA-Z])Al(?![a-zA-Z])')
    
    found_issues = False
    issue_count = 0

    # 创建一个新的工作簿，用于存放含有错误的行
    error_wb = Workbook()
    error_wb.remove(error_wb.active) # 移除默认创建的空白工作表

    # 遍历所有的 sheet
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        print(f"\n📌 正在检查工作表: {sheet_name}...")
        
        max_row = ws.max_row
        if max_row <= 1:
            print("  工作表为空或只有表头，已跳过。")
            continue
            
        error_ws = error_wb.create_sheet(title=sheet_name)
        has_error_in_sheet = False
        
        # 使用 tqdm 显示进度条
        for row_idx, row in enumerate(tqdm(ws.iter_rows(min_row=1, max_row=max_row), total=max_row, desc=f"处理 {sheet_name}", unit="行"), start=1):
            row_has_error = False
            
            # 第一行默认当做表头，无论有没有错误都先写入到错误文件中，方便对应
            if row_idx == 1:
                header_values = [cell.value for cell in row]
                error_ws.append(header_values)
                
            # 检查当前行（只查F列及之后）
            for cell in row[5:]:
                if cell.value and isinstance(cell.value, str):
                    if pattern.search(cell.value):
                        # 发现错误，整格标黄
                        cell.fill = yellow_fill
                        row_has_error = True
                        found_issues = True
                        issue_count += 1
                        
            # 如果当前行有错误，把这行数据写入到错误文件
            if row_has_error:
                row_values = [cell.value for cell in row]
                error_ws.append(row_values)
                has_error_in_sheet = True
                
        # 如果当前 sheet 没有发现任何错误，就把刚在 error_wb 里建的同名 sheet 删掉
        if not has_error_in_sheet:
            error_wb.remove(error_ws)

    if found_issues:
        dir_name = os.path.dirname(file_path)
        # 如果传入了第二个参数作为输出目录，则使用它
        if len(sys.argv) > 2:
            dir_name = sys.argv[2]
            if not os.path.exists(dir_name):
                os.makedirs(dir_name, exist_ok=True)
                
        base_name = os.path.basename(file_path)
        name, ext = os.path.splitext(base_name)
        
        # 两个输出路径
        new_file_path = os.path.join(dir_name, f"{name}_标黄排查版{ext}")
        error_only_path = os.path.join(dir_name, f"{name}_仅错误行提取版{ext}")
        
        print("\n正在保存文件...")
        try:
            wb.save(new_file_path)
            error_wb.save(error_only_path)
            
            print("\n" + "="*60)
            print(f"⚠️ 排查完毕！共发现 {issue_count} 处把 AI 写成 Al 的错误。")
            print(f"✅ 已生成完整高亮版本文件:\n   👉 {new_file_path}")
            print(f"✅ 已单独提取错误行文件:\n   👉 {error_only_path}")
            print("="*60)
        except PermissionError:
            print(f"\n❌ 错误: 保存失败，请检查文件是否正在被 Excel 打开: {new_file_path}")
    else:
        print("\n" + "="*60)
        print("🎉 排查完毕！F列之后的所有数据中，没有发现任何将 AI 误写为 Al 的情况。")
        print("="*60)

if __name__ == "__main__":
    main()
