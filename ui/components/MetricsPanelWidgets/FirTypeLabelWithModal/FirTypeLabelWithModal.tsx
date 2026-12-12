import React, { useState } from 'react';
import { FIR_TYPE_INTERNATIONAL } from '../../../utils/metric_formatters/metric_formatters';
import './FirTypeLabelWithModal.scss';
import { getFirTypeDescription } from '../utils/utils';

export const FirTypeLabelWithModal: React.FC<{ readonly firType: string }> = ({ firType }) => {
  const [isHovered, setIsHovered] = useState(false);
  const isInternational = firType.toLowerCase() === FIR_TYPE_INTERNATIONAL;
  const description = getFirTypeDescription(firType);

  return (
    <span
      className="mpw-fir-type"
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      onFocus={() => {
        setIsHovered(true);
      }}
      onBlur={() => {
        setIsHovered(false);
      }}
    >
      <span
        tabIndex={0}
        aria-describedby={isHovered ? 'fir-type-info-modal' : undefined}
        className={`mpw-fir-type__label ${
          isInternational ? 'mpw-fir-type__label--international' : 'mpw-fir-type__label--domestic'
        }`}
      >
        {firType}
      </span>
      {isHovered && (
        <div id="fir-type-info-modal" role="tooltip" className="mpw-fir-type__tooltip">
          {description}
        </div>
      )}
    </span>
  );
};
