import { DOT_COLORS } from './constants';
import type { BridgeOverSegment, FlowPuzzle } from './types';

interface BridgeLayerProps {
  level: FlowPuzzle;
  bridgeOverSegments: BridgeOverSegment[];
}

/** Khung cầu vượt và các đoạn đường ngang đi trên mặt cầu. */
export function BridgeLayer({ level, bridgeOverSegments }: BridgeLayerProps) {
  return (
    <>
      {/* Lớp 2: Khung cầu vượt 1 ô (vẽ đè lên đường dọc bên dưới) */}
      {level.variant === 'bridge' &&
        level.bridges.map((br) => {
          const cx = br.c * 100 + 50;
          const cy = br.r * 100 + 50;
          // Thiết kế vòm cầu 3D cong nổi bật hơn
          const topRail = `M ${cx - 48} ${cy - 24} L ${cx - 20} ${cy - 24} Q ${cx} ${cy - 38} ${cx + 20} ${cy - 24} L ${cx + 48} ${cy - 24}`;
          const botRail = `M ${cx - 48} ${cy + 24} L ${cx - 20} ${cy + 24} Q ${cx} ${cy + 38} ${cx + 20} ${cy + 24} L ${cx + 48} ${cy + 24}`;
          const deckShape = `M ${cx - 48} ${cy - 24} L ${cx - 20} ${cy - 24} Q ${cx} ${cy - 38} ${cx + 20} ${cy - 24} L ${cx + 48} ${cy - 24} L ${cx + 48} ${cy + 24} L ${cx + 20} ${cy + 24} Q ${cx} ${cy + 38} ${cx - 20} ${cy + 24} L ${cx - 48} ${cy + 24} Z`;

          return (
            <g key={br.id}>
              {/* Nền mặt cầu tối che đường đi dọc bên dưới */}
              <path d={deckShape} fill="#0d1424" stroke="#334155" strokeWidth={1.5} />
              {/* Hai lan can cầu uốn vòm 3D trắng sáng */}
              <path
                d={topRail}
                fill="none"
                stroke="#f8fafc"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={botRail}
                fill="none"
                stroke="#f8fafc"
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

      {/* Lớp 3: Đoạn đường ngang đi TRÊN mặt cầu */}
      {bridgeOverSegments.map((seg) => {
        const col = DOT_COLORS[(seg.color - 1) % DOT_COLORS.length];
        return (
          <g key={seg.key}>
            <line
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke={col.glow}
              strokeWidth={36}
              strokeLinecap="butt"
              opacity={0.5}
            />
            <line
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke={col.hex}
              strokeWidth={28}
              strokeLinecap="butt"
            />
            <line
              x1={seg.x1}
              y1={seg.y1}
              x2={seg.x2}
              y2={seg.y2}
              stroke={col.light}
              strokeWidth={7}
              strokeLinecap="butt"
              opacity={seg.complete ? 0.9 : 0.45}
              strokeDasharray={seg.complete ? '12 16' : undefined}
              className={seg.complete ? 'flow-pipe-dash' : undefined}
            />
          </g>
        );
      })}
    </>
  );
}
