import React, { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';
import {
  computeFlowConnectorGeometry,
  FLOW_CONNECTOR_GRID_SELECTOR,
} from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import type { FlowConnectorGeometry } from '../../utils/temporal_heatmap_model/temporal_heatmap_model';
import './TemporalImpactHeatmap.scss';

interface HeatmapFlowConnectorProps {
  /** The element holding the two input charts and the opportunity chart. */
  readonly containerRef: RefObject<HTMLElement | null>;
  /** Changes whenever the charts may have moved, such as when data loads. */
  readonly layoutKey: unknown;
}

/**
 * Thin lines that run from the middle of each small input chart, merge in the
 * gap between the columns, and end in an arrow at the opportunity chart, so the
 * three charts read as two inputs feeding one result. Measures the charts'
 * grids in the page, so it follows them wherever the layout puts them.
 */
export const HeatmapFlowConnector: React.FC<HeatmapFlowConnectorProps> = ({
  containerRef,
  layoutKey,
}) => {
  const [geometry, setGeometry] = useState<FlowConnectorGeometry | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const grids = Array.from(container.querySelectorAll(FLOW_CONNECTOR_GRID_SELECTOR));
      const target = grids[2];
      // The arrow stops at the opportunity chart's panel, or its SVG without one.
      const targetBox =
        target?.closest('.temporal-heatmap__result-panel') ?? target?.closest('svg');
      if (grids.length < 3 || !target || !targetBox) {
        setGeometry(null);
        return;
      }
      setGeometry(
        computeFlowConnectorGeometry({
          container: container.getBoundingClientRect(),
          inputGrids: [grids[0]!.getBoundingClientRect(), grids[1]!.getBoundingClientRect()],
          targetGrid: target.getBoundingClientRect(),
          targetBox: targetBox.getBoundingClientRect(),
        })
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    container.querySelectorAll('svg').forEach((svg) => observer.observe(svg));
    return () => observer.disconnect();
  }, [containerRef, layoutKey]);

  if (!geometry) return null;
  return (
    <svg className="temporal-heatmap__flow-connector" aria-hidden="true">
      <defs>
        <marker
          id="temporal-heatmap-flow-arrow"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 z" className="temporal-heatmap__flow-arrowhead" />
        </marker>
      </defs>
      {geometry.branchPaths.map((d) => (
        <path key={d} d={d} className="temporal-heatmap__flow-line" />
      ))}
      <path
        d={geometry.trunkPath}
        className="temporal-heatmap__flow-line"
        markerEnd="url(#temporal-heatmap-flow-arrow)"
      />
      <circle
        cx={geometry.junction.x}
        cy={geometry.junction.y}
        r={2.5}
        className="temporal-heatmap__flow-junction"
      />
    </svg>
  );
};
