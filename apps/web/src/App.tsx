import { useEffect, useRef } from "react";
import { createScene } from "./scene/createScene";

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    return createScene(canvasRef.current);
  }, []);

  return (
    <main>
      <h1 className="visually-hidden">Apogee</h1>
      <canvas ref={canvasRef} className="scene" aria-label="3D view of Earth" role="img" />
    </main>
  );
}
