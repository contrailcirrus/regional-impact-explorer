import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { SigmoidMidpointSlider } from './SigmoidMidpointSlider';

describe('SigmoidMidpointSlider', () => {
  it('reports a changed value once after pointer release and blur', () => {
    const onChangeComplete = vi.fn();
    const SliderHarness = () => {
      const [midpoint, setMidpoint] = useState(0.5);
      return (
        <SigmoidMidpointSlider
          label="Impact"
          ariaLabel="Impact threshold"
          midpoint={midpoint}
          direction="higher-is-better"
          band={0.1}
          onChange={setMidpoint}
          onChangeComplete={onChangeComplete}
        />
      );
    };

    render(<SliderHarness />);
    const slider = screen.getByRole('slider', { name: 'Impact threshold' });

    fireEvent.change(slider, { target: { value: '0.72' } });
    fireEvent.pointerUp(slider);
    fireEvent.blur(slider);

    expect(onChangeComplete).toHaveBeenCalledOnce();
    expect(onChangeComplete).toHaveBeenCalledWith(0.72);
  });

  it('does not report an unchanged value', () => {
    const onChangeComplete = vi.fn();
    render(
      <SigmoidMidpointSlider
        label="Impact"
        ariaLabel="Impact threshold"
        midpoint={0.5}
        direction="higher-is-better"
        band={0.1}
        onChange={vi.fn()}
        onChangeComplete={onChangeComplete}
      />
    );

    fireEvent.pointerUp(screen.getByRole('slider', { name: 'Impact threshold' }));

    expect(onChangeComplete).not.toHaveBeenCalled();
  });
});
