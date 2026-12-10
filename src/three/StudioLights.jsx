import { Environment, Lightformer } from '@react-three/drei'

/** Local (no-network) studio environment for PBR metals + key/rim lights. */
export default function StudioLights({ rim = true, intensity = 1 }) {
  return (
    <>
      <ambientLight intensity={0.2 * intensity} />
      <directionalLight position={[3, 5, 4]} intensity={1.6 * intensity} />
      {rim && <pointLight position={[-3, 1, -2.5]} intensity={14 * intensity} color="#ff6b1a" distance={10} />}
      <pointLight position={[3, -2, 2]} intensity={3 * intensity} color="#3fb6ff" distance={9} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, -2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#3fb6ff" position={[-5, 0, 1]} scale={[3, 8, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={2} color="#ff8a3d" position={[5, -1, 1]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={1.5} position={[0, 0, 6]} scale={3} />
      </Environment>
    </>
  )
}
