export type CounterControls={replay:()=>void;stop:()=>void;left:()=>void;right:()=>void;reset:()=>void};
export function createCounterScene(options:{canvas:HTMLCanvasElement;anchors:Record<string,HTMLElement|null>;onReady:(controls:CounterControls)=>void;onMotion:(active:boolean)=>void;onFailure:(error?:unknown)=>void;signal:AbortSignal}):Promise<void>;
