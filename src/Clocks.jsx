import { For } from 'solid-js';

// Analog clock drawn in SVG. h is 0-11 (0 shows as 12), m is 0-59.
export function AnalogClock(props) {
  const hourAngle = () => ((props.h % 12) + props.m / 60) * 30;
  const minuteAngle = () => props.m * 6;
  const ticks = Array.from({ length: 60 }, (_, i) => i);
  const numbers = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <svg class="analog" viewBox="-100 -100 200 200" role="img" aria-label="clock" direction="ltr">
      <circle r="96" class="face" />
      <For each={ticks}>
        {(i) => (
          <line
            class={i % 5 === 0 ? 'tick big' : 'tick'}
            y1={-88}
            y2={i % 5 === 0 ? -78 : -83}
            transform={`rotate(${i * 6})`}
          />
        )}
      </For>
      <For each={numbers}>
        {(n) => {
          const a = (n * 30 * Math.PI) / 180;
          return (
            <text class="num" x={Math.sin(a) * 64} y={-Math.cos(a) * 64} dy="0.35em">
              {n}
            </text>
          );
        }}
      </For>
      <line class="hand hour" y1="8" y2="-44" transform={`rotate(${hourAngle()})`} />
      <line class="hand minute" y1="10" y2="-70" transform={`rotate(${minuteAngle()})`} />
      <circle r="5" class="pin" />
    </svg>
  );
}

export function DigitalClock(props) {
  const hh = () => String(props.h % 12 === 0 ? 12 : props.h % 12);
  const mm = () => String(props.m).padStart(2, '0');
  return (
    <div class="digital" dir="ltr" role="img" aria-label={`${hh()}:${mm()}`}>
      {hh()}
      <span class="colon">:</span>
      {mm()}
    </div>
  );
}
