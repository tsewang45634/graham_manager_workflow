import { useId, type ReactNode } from "react";

const Frame = ({ label, children }: { label: string; children: ReactNode }) => (
  <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" role="img" aria-label={label}>{children}</svg>
);

function Sky() {
  const id = useId();
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#5d6f9d" /><stop offset=".75" stopColor="#f0b48f" /></linearGradient></defs>
    <rect width="400" height="500" fill={`url(#${id})`} />
    <path d="M0 270 60 205 95 232 150 160 205 222 250 180 320 240 400 190V500H0Z" fill="#a9a6c2" />
    <path d="M150 160 128 190 146 184 158 196 176 189ZM250 180 233 196 249 196 262 201 272 199Z" fill="#fbeee6" />
    <path d="M0 320Q90 262 200 306T400 282V500H0Z" fill="#6f7596" />
  </>;
}

interface TowerProps { x: number; y: number; w: number; rows: number; cols: number; front: string; side: string }
function Tower({ x, y, w, rows, cols, front, side }: TowerProps) {
  const cell = w / cols;
  return <>
    <path d={`M${x} ${y}h${w}V470h-${w}Z`} fill={front} />
    <path d={`M${x + w} ${y}l${w * 0.24} 14V470h-${w * 0.24}Z`} fill={side} />
    <path d={`M${x - 5} ${y - 8}h${w + 10}v9h-${w + 10}Z`} fill="#f3dfd0" />
    {Array.from({ length: rows * cols }, (_, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const wx = x + c * cell + cell * 0.2, wy = y + 20 + r * 34;
      return <g key={i}>
        <rect x={wx} y={wy} width={cell * 0.6} height="18" fill={(r * 5 + c * 3 + rows) % 4 ? "#ffd98a" : "#4b4c6b"} />
        <rect x={wx - 4} y={wy + 18} width={cell * 0.6 + 8} height="4" fill="#f3dfd0" />
      </g>;
    })}
  </>;
}

const Tree = ({ x, y, r }: { x: number; y: number; r: number }) => <>
  <rect x={x - 3} y={y} width="6" height={r} fill="#4b3436" />
  <circle cx={x} cy={y} r={r} fill="#41583f" />
  <path d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${r * 1.5} -${r * 0.85}a${r} ${r} 0 0 0 -${r * 0.9} ${r * 1.4}Z`} fill="#6d8455" />
</>;

export const Building = () => (
  <Frame label="Brick apartment towers at dusk with hills behind">
    <Sky />
    <Tower x={232} y={205} w={96} rows={7} cols={3} front="#c98566" side="#93543f" />
    <Tower x={78} y={120} w={130} rows={9} cols={4} front="#b4543d" side="#7c3430" />
    <rect x="118" y="425" width="50" height="45" fill="#33283a" />
    <rect x="123" y="430" width="19" height="40" fill="#ffd98a" /><rect x="145" y="430" width="19" height="40" fill="#ffd98a" />
    <path d="M106 416h74v9h-74Z" fill="#f3dfd0" /><path d="M0 470h400v30H0Z" fill="#3d3547" /><path d="M118 470h50l24 30H96Z" fill="#8d7d83" />
    <Tree x={40} y={440} r={28} /><Tree x={222} y={448} r={21} /><Tree x={362} y={436} r={32} />
  </Frame>
);

const Room = () => (
  <Frame label="Living room with a sofa and a mountain view">
    <rect width="400" height="500" fill="#ecd3bf" />
    <svg x="60" y="60" width="280" height="230" viewBox="0 90 400 260" preserveAspectRatio="xMidYMid slice"><Sky /></svg>
    <path d="M60 60h280v230H60ZM200 60v230" fill="none" stroke="#fff8f1" strokeWidth="12" />
    <path d="M42 48h34v262H42ZM324 48h34v262h-34Z" fill="#b4543d" />
    <path d="M0 350h400v150H0Z" fill="#a8765a" /><ellipse cx="200" cy="432" rx="180" ry="34" fill="#8e5f49" />
    <rect x="70" y="300" width="260" height="66" rx="16" fill="#56739a" /><rect x="50" y="345" width="300" height="62" rx="16" fill="#6b8ab2" />
    <path d="M200 350v52" stroke="#56739a" strokeWidth="4" /><rect x="88" y="318" width="54" height="44" rx="8" fill="#f6d98f" />
  </Frame>
);

const Van = () => (
  <Frame label="White pick-up van on a road">
    <Sky />
    <path d="M0 360h400v140H0Z" fill="#4b4457" /><path d="M0 426h70m50 0h70m50 0h70m50 0h70" stroke="#f3dfd0" strokeWidth="7" />
    <ellipse cx="200" cy="402" rx="150" ry="12" fill="#2d2838" />
    <path d="M58 390V292q0-34 36-34h148q22 0 34 18l28 44 28 8q14 4 14 20v42Z" fill="#f6f1ec" /><path d="M58 350h288v40H58Z" fill="#b4543d" />
    <path d="M82 280h62v42H82ZM154 280h62v42h-62ZM226 280h20q10 0 16 9l20 33h-56Z" fill="#46587a" />
    <g fill="#1f1c28"><circle cx="118" cy="392" r="27" /><circle cx="288" cy="392" r="27" /></g>
    <g fill="#c9c2c0"><circle cx="118" cy="392" r="12" /><circle cx="288" cy="392" r="12" /></g>
  </Frame>
);

export const SCENES = [Building, Room, Van, Building];
