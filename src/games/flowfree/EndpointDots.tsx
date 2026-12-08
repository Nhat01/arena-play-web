import { DOT_COLORS } from './constants';
import { cellKey } from './pathUtils';
import type { Cell, FlowPair, Point2D } from './types';

interface EndpointDotsProps {
  pairs: FlowPair[];
  completedColors: Set<number>;
  drawingColor: number | null;
  justCompletedColor: number | null;
  targetHighlightKey: string | null;
  ballRad: number;
  getCellCenter: (cell: Cell) => Point2D;
}

/** Các chấm đầu/cuối của từng cặp, vẽ dạng bóng ngọc 3D với hiệu ứng hoàn thành và khóa mục tiêu. */
export function EndpointDots({
  pairs,
  completedColors,
  drawingColor,
  justCompletedColor,
  targetHighlightKey,
  ballRad,
  getCellCenter,
}: EndpointDotsProps) {
  return (
    <>
      {pairs.map((pair) => {
        const colIdx = (pair.color - 1) % DOT_COLORS.length;
        const col = DOT_COLORS[colIdx];
        const complete = completedColors.has(pair.color);
        const isDrawing = drawingColor === pair.color;
        const isJustCompleted = justCompletedColor === pair.color;

        return [pair.a, pair.b].map((cell, ei) => {
          const { x: cx, y: cy } = getCellCenter(cell);
          const rad = isDrawing ? ballRad * 1.06 : ballRad;
          const hx = cx - rad * 0.34;
          const hy = cy - rad * 0.4;
          const isTargetPartner = targetHighlightKey === cellKey(cell);

          return (
            <g key={`dot-${pair.color}-${ei}`} pointerEvents="none">
              {isJustCompleted && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={rad * 1.25}
                  fill="none"
                  stroke={col.light}
                  strokeWidth={3.5}
                  className="animate-node-ring"
                />
              )}
              {/* bóng đổ mềm dưới chân */}
              <ellipse
                cx={cx}
                cy={cy + rad * 1.02}
                rx={rad * 0.82}
                ry={rad * 0.26}
                fill="#000000"
                opacity={0.38}
              />
              {/* vòng sáng: nhấp nháy khi chưa nối, sáng đều khi đã nối */}
              <circle
                cx={cx}
                cy={cy}
                r={rad * 1.3}
                fill={col.glow}
                opacity={complete ? 0.7 : 0.3}
                className={complete ? undefined : 'flow-ball-pulse'}
              />
              {isTargetPartner && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={rad * 1.48}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  strokeDasharray="6 5"
                  opacity={0.9}
                />
              )}
              {/* đế tối làm bóng nổi bật khỏi nền */}
              <circle cx={cx} cy={cy} r={rad * 1.1} fill="#0b1020" stroke="#475569" strokeWidth={1} />
              {/* thân bóng: sáng → màu gốc → tối cùng tông */}
              <circle
                cx={cx}
                cy={cy}
                r={rad}
                fill={`url(#flow-dot-${colIdx})`}
                stroke={complete ? '#ffffff' : col.light}
                strokeOpacity={complete ? 1 : 0.6}
                strokeWidth={complete ? 2.5 : 1.5}
              />
              {/* ánh sáng phản chiếu mỏng ở đáy */}
              <path
                d={`M ${cx - rad * 0.62} ${cy + rad * 0.5} A ${rad * 0.8} ${rad * 0.8} 0 0 0 ${cx + rad * 0.62} ${cy + rad * 0.5}`}
                fill="none"
                stroke={col.light}
                strokeOpacity={0.4}
                strokeWidth={Math.max(1.5, rad * 0.1)}
                strokeLinecap="round"
              />
              {/* điểm sáng chính */}
              <ellipse
                cx={hx}
                cy={hy}
                rx={rad * 0.3}
                ry={rad * 0.18}
                fill="#ffffff"
                opacity={0.88}
                transform={`rotate(-35 ${hx} ${hy})`}
              />
              {/* dấu tích khi cặp đã được nối */}
              {complete && (
                <path
                  d={`M ${cx - rad * 0.3} ${cy + rad * 0.04} L ${cx - rad * 0.06} ${cy + rad * 0.28} L ${cx + rad * 0.34} ${cy - rad * 0.2}`}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={Math.max(2, rad * 0.16)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          );
        });
      })}
    </>
  );
}
