/**
 * @fileoverview Hover readout for the temporal heatmaps: one row per chart
 * (warming, traffic, and the opportunity score computed from them) showing the
 * hovered cell's score and underlying value.
 */

import * as React from 'react';
import { formatTonnesCo2e } from '../../utils/metric_formatters/metric_formatters';
import {
  formatBadgeFlightText,
  getCongestionColor,
  getImpactColor,
  getOpportunityScoreColor,
} from '../../utils/opportunity_scale/opportunity_scale';
import './HeatmapHoverTable.scss';
import type { HeatmapHoverTableProps } from './TemporalImpactHeatmap.types';

export const HeatmapHoverTable = React.memo(({ hoveredCell, gwp }: HeatmapHoverTableProps) => (
  <div
    className={`temporal-heatmap__hover-info${
      hoveredCell ? ' temporal-heatmap__hover-info--active' : ''
    }`}
  >
    <table className="temporal-heatmap__hover-table">
      <caption className="temporal-heatmap__hover-caption">
        {hoveredCell ? (
          <strong>
            {hoveredCell.month}, {hoveredCell.hour}
          </strong>
        ) : (
          <span className="temporal-heatmap__hover-hint">
            Hover over a square to see its numbers in all three charts
          </span>
        )}
      </caption>
      <colgroup>
        <col className="temporal-heatmap__hover-col-chart" />
        <col className="temporal-heatmap__hover-col-score" />
        <col />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">Chart</th>
          <th scope="col">Score (0–1)</th>
          <th scope="col">Underlying value</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Warming</th>
          <td
            className="temporal-heatmap__hover-score"
            style={hoveredCell ? { color: getImpactColor(hoveredCell.normImpact ?? 0) } : undefined}
          >
            {hoveredCell ? (hoveredCell.normImpact ?? 0).toFixed(2) : '–'}
          </td>
          <td className="temporal-heatmap__hover-value">
            {hoveredCell
              ? formatTonnesCo2e(hoveredCell.dailyCo2e, `CO₂e (${gwp}) per day from contrails`)
              : '–'}
          </td>
        </tr>
        <tr className="temporal-heatmap__hover-note-row">
          <td colSpan={3}>Higher = more warming to avoid</td>
        </tr>
        <tr>
          <th scope="row">Traffic</th>
          <td
            className="temporal-heatmap__hover-score"
            style={
              hoveredCell ? { color: getCongestionColor(hoveredCell.congestion ?? 0) } : undefined
            }
          >
            {hoveredCell ? (hoveredCell.congestion ?? 0).toFixed(2) : '–'}
          </td>
          <td className="temporal-heatmap__hover-value">
            {hoveredCell
              ? formatBadgeFlightText(hoveredCell.dailyFlightDistanceKm, hoveredCell.rawCongestion)
              : '–'}
          </td>
        </tr>
        <tr className="temporal-heatmap__hover-note-row">
          <td colSpan={3}>Higher = less room to reroute</td>
        </tr>
        <tr className="temporal-heatmap__hover-result-row">
          <th scope="row">Opportunity</th>
          <td
            className="temporal-heatmap__hover-score"
            style={
              hoveredCell ? { color: getOpportunityScoreColor(hoveredCell.score ?? 0) } : undefined
            }
          >
            {hoveredCell ? (hoveredCell.score ?? 0).toFixed(2) : '–'}
          </td>
          <td className="temporal-heatmap__hover-value">
            {hoveredCell ? (
              <>
                <span
                  className="temporal-heatmap__hover-operand"
                  style={{ color: getImpactColor(hoveredCell.normImpact ?? 0) }}
                >
                  {(hoveredCell.normImpact ?? 0).toFixed(2)}
                </span>
                {' × (1 − '}
                <span
                  className="temporal-heatmap__hover-operand"
                  style={{ color: getCongestionColor(hoveredCell.congestion ?? 0) }}
                >
                  {(hoveredCell.congestion ?? 0).toFixed(2)}
                </span>
                {')'}
              </>
            ) : (
              'Warming × (1 − traffic)'
            )}
          </td>
        </tr>
        <tr className="temporal-heatmap__hover-note-row">
          <td colSpan={3}>Higher = better time to reroute</td>
        </tr>
      </tbody>
    </table>
  </div>
));

HeatmapHoverTable.displayName = 'HeatmapHoverTable';
