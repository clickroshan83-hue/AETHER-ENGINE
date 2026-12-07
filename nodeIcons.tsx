import {
  Box,
  Circle,
  Database,
  Lightbulb,
  Package,
  RectangleHorizontal,
  Sun,
  Triangle,
  Video,
} from 'lucide-react';
import { nodeTypeLabel, type NodeType } from '@aether/project-format';

export function NodeIcon({ type, size = 18 }: { type: NodeType; size?: number }) {
  switch (type) {
    case 'cube':
      return <Box size={size} />;
    case 'sphere':
      return <Circle size={size} />;
    case 'plane':
      return <RectangleHorizontal size={size} />;
    case 'cylinder':
      return <Database size={size} />;
    case 'cone':
      return <Triangle size={size} />;
    case 'directionalLight':
      return <Sun size={size} />;
    case 'pointLight':
      return <Lightbulb size={size} />;
    case 'camera':
      return <Video size={size} />;
    case 'model':
      return <Package size={size} />;
  }
}

export function nodeTypeName(type: NodeType): string {
  return nodeTypeLabel(type);
}
