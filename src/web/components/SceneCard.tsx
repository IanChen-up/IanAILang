import { cn } from '@/lib/utils';
import type { RescueScene } from '@/types';
import { 
  Stethoscope, 
  Search, 
  Package, 
  AlertTriangle, 
  MessageCircle,
  HelpCircle,
  type LucideIcon
} from 'lucide-react';

interface SceneCardProps {
  scene: RescueScene;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

const iconMap: Record<string, LucideIcon> = {
  Stethoscope,
  Search,
  Package,
  AlertTriangle,
  MessageCircle,
};

export const SceneCard = ({ scene, isActive, onClick, className }: SceneCardProps) => {
  const IconComponent = iconMap[scene.icon] || HelpCircle;

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative w-full text-left rounded-2xl p-4 transition-all duration-300',
        'border-2 hover:shadow-lg',
        isActive
          ? 'border-current shadow-lg scale-[1.02]'
          : 'border-transparent hover:border-gray-200 bg-white',
        className
      )}
      style={{
        backgroundColor: isActive ? `${scene.color}15` : undefined,
        borderColor: isActive ? scene.color : undefined,
      }}
    >
      {/* Icon */}
      <div
        className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-transform duration-300',
          'group-hover:scale-110'
        )}
        style={{ backgroundColor: `${scene.color}20` }}
      >
        <IconComponent
          className="w-6 h-6 transition-colors"
          style={{ color: scene.color }}
        />
      </div>

      {/* Content */}
      <h3
        className="font-bold text-gray-900 mb-1 transition-colors"
        style={{ color: isActive ? scene.color : undefined }}
      >
        {scene.name}
      </h3>
      <p className="text-xs text-gray-500 mb-2">{scene.nameMy}</p>
      <p className="text-xs text-gray-400 line-clamp-2">{scene.description}</p>

      {/* Active Indicator */}
      {isActive && (
        <div
          className="absolute top-3 right-3 w-3 h-3 rounded-full animate-pulse"
          style={{ backgroundColor: scene.color }}
        />
      )}

      {/* Hover Gradient */}
      <div
        className={cn(
          'absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none',
        )}
        style={{
          background: `linear-gradient(135deg, ${scene.color}08 0%, transparent 50%)`,
        }}
      />
    </button>
  );
};
