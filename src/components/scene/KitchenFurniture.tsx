import { KITCHEN_FURNITURE } from '../../data/floorplan';
import { BoxCm } from './BoxCm';

/**
 * Cucina STRETTAMENTE LINEARE su UNA SOLA PARETE (parete Est, x = 210..270, z = 6..286).
 * Nessuna composizione ad angolo / a L / doppia.
 * Composizione da foto di riferimento: colonna forno/microonde, lavello nero incassato,
 * base piano lavoro e piano cottura a gas con pensili e cappa/box in linea.
 * Frigorifero e tavolo compatto libero sul lato sinistro con passaggio verso la portafinestra.
 */
export function KitchenFurniture() {
  const { linearRun, fridge, table } = KITCHEN_FURNITURE;
  const runX = linearRun.x;
  const depth = linearRun.depthCm;
  const counterH = linearRun.counterHeightCm;
  const wallBottom = linearRun.wallUnitBottomCm;
  const wallUnitH = linearRun.wallUnitHeightCm;
  const wallUnitD = linearRun.wallUnitDepthCm;

  const frontColor = '#ded8ce'; // cashmere opaco caldo
  const oakAccent = '#a9855c';
  const counterColor = '#33363b'; // top antracite/pietra
  const wallUnitColor = '#eae6de';

  return (
    <group>
      {/* Schienale / paraschizzi lungo la parete Est */}
      <BoxCm
        x={runX + depth - 1.5}
        y={counterH}
        z={66}
        w={1.5}
        h={wallBottom - counterH}
        d={220}
        color="#d7d2c8"
        roughness={0.42}
        castShadow={false}
      />

      {/* Moduli strictly linear su parete Est */}
      {linearRun.modules.map((mod) => {
        if (mod.kind === 'tall-oven') {
          // Colonna forno / microonde (60 x 60 x 216 cm)
          return (
            <group key={mod.id}>
              {/* Zoccolo */}
              <BoxCm x={runX + 3} y={0} z={mod.z} w={depth - 3} h={10} d={mod.lengthCm} color="#2c2e33" roughness={0.5} />
              {/* Corpo colonna */}
              <BoxCm x={runX + 2} y={10} z={mod.z + 0.5} w={depth - 2} h={linearRun.tallHeightCm - 10} d={mod.lengthCm - 1} color={frontColor} roughness={0.45} />
              {/* Finitura superiore */}
              <BoxCm x={runX} y={linearRun.tallHeightCm} z={mod.z} w={depth} h={4} d={mod.lengthCm} color={oakAccent} roughness={0.55} />
              {/* Forno incassato */}
              <BoxCm x={runX - 0.8} y={84} z={mod.z + 4} w={3} h={58} d={52} color="#1b1d20" roughness={0.18} metalness={0.6} />
              <BoxCm x={runX - 2.2} y={136} z={mod.z + 9} w={2} h={2} d={42} color="#c2c5ca" roughness={0.25} metalness={0.85} />
              {/* Microonde incassato sopra il forno */}
              <BoxCm x={runX - 0.8} y={148} z={mod.z + 4} w={3} h={36} d={52} color="#202327" roughness={0.2} metalness={0.55} />
              <BoxCm x={runX - 1.2} y={154} z={mod.z + 9} w={1} h={24} d={34} color="#0c0e11" roughness={0.08} metalness={0.85} />
              {/* Gole / maniglie inferiori e superiori */}
              <BoxCm x={runX - 0.8} y={76} z={mod.z + 8} w={1.5} h={1.8} d={44} color="#3a3d42" roughness={0.35} metalness={0.6} />
            </group>
          );
        }

        return (
          <group key={mod.id}>
            {/* Zoccolo */}
            <BoxCm x={runX + 4} y={0} z={mod.z} w={depth - 4} h={10} d={mod.lengthCm} color="#2c2e33" roughness={0.5} />
            {/* Base */}
            <BoxCm x={runX + 1.5} y={10} z={mod.z + 0.5} w={depth - 1.5} h={counterH - 14} d={mod.lengthCm - 1} color={frontColor} roughness={0.45} />
            {/* Linea divisione anta / cassetto */}
            <BoxCm x={runX} y={counterH - 22} z={mod.z + 2} w={1.5} h={1.2} d={mod.lengthCm - 4} color="#968f84" roughness={0.5} />
            {/* Top */}
            <BoxCm x={runX} y={counterH - 4} z={mod.z} w={depth} h={4} d={mod.lengthCm} color={counterColor} roughness={0.32} metalness={0.18} />

            {/* Pensile in linea (parete Est) */}
            <BoxCm
              x={runX + depth - wallUnitD}
              y={wallBottom}
              z={mod.z + 0.5}
              w={wallUnitD}
              h={wallUnitH}
              d={mod.lengthCm - 1}
              color={mod.kind === 'hob' ? '#d8d3ca' : wallUnitColor}
              roughness={0.42}
            />
            {/* Barra fascia sottopensile legno */}
            <BoxCm
              x={runX + depth - wallUnitD}
              y={wallBottom - 2}
              z={mod.z}
              w={wallUnitD}
              h={2}
              d={mod.lengthCm}
              color={oakAccent}
              roughness={0.55}
            />

            {/* Dettagli specifici per Lavello Nero Incassato */}
            {mod.kind === 'sink' && (
              <group>
                {/* Bordo lavello nero */}
                <BoxCm x={runX + 7} y={counterH - 0.5} z={mod.z + 10} w={46} h={1.4} d={60} color="#17191c" roughness={0.38} metalness={0.15} />
                {/* Vasca scura incassata */}
                <BoxCm x={runX + 10} y={counterH - 0.1} z={mod.z + 13} w={40} h={0.6} d={54} color="#0b0c0e" roughness={0.25} metalness={0.2} />
                {/* Miscelatore ad arco cromato */}
                <BoxCm x={runX + 52} y={counterH} z={mod.z + 39} w={4} h={28} d={4} color="#26292e" roughness={0.28} metalness={0.75} />
                <BoxCm x={runX + 36} y={counterH + 26} z={mod.z + 39} w={20} h={3.5} d={3.5} color="#26292e" roughness={0.28} metalness={0.75} />
                <BoxCm x={runX + 36} y={counterH + 21} z={mod.z + 39} w={3} h={6} d={3.5} color="#26292e" roughness={0.28} metalness={0.75} />
              </group>
            )}

            {/* Dettagli specifici per Piano Cottura a Gas + Cappa/Box integrata */}
            {mod.kind === 'hob' && (
              <group>
                {/* Piano cottura inox/vetro nero */}
                <BoxCm x={runX + 8} y={counterH} z={mod.z + 8} w={46} h={1.4} d={64} color="#202327" roughness={0.24} metalness={0.55} />
                {/* 4 Bruciatori a gas con griglie */}
                {[
                  [runX + 19, mod.z + 22],
                  [runX + 41, mod.z + 22],
                  [runX + 19, mod.z + 54],
                  [runX + 41, mod.z + 54],
                ].map(([bx, bz], idx) => (
                  <group key={idx}>
                    <BoxCm x={bx - 7} y={counterH + 1.4} z={bz - 7} w={14} h={1.8} d={14} color="#111315" roughness={0.6} metalness={0.35} />
                    <mesh position={[(bx) * 0.01, (counterH + 2.2) * 0.01, (bz) * 0.01]}>
                      <cylinderGeometry args={[0.042, 0.046, 0.022, 16]} />
                      <meshStandardMaterial color="#3b4048" roughness={0.3} metalness={0.8} />
                    </mesh>
                  </group>
                ))}
                {/* Box cappa aspirante integrata sotto il pensile */}
                <BoxCm
                  x={runX + depth - 42}
                  y={wallBottom - 8}
                  z={mod.z + 5}
                  w={42}
                  h={8}
                  d={70}
                  color="#3b3e44"
                  roughness={0.35}
                  metalness={0.65}
                />
              </group>
            )}
          </group>
        );
      })}

      {/* ================================================================= */}
      {/* FRIGORIFERO libero lato sinistro (Ovest)                          */}
      {/* ================================================================= */}
      <group>
        <BoxCm x={fridge.x} y={0} z={fridge.z} w={fridge.w} d={fridge.d} h={fridge.h} color="#bcc2c9" roughness={0.3} metalness={0.55} />
        {/* Separazione congelatore / frigo */}
        <BoxCm x={fridge.x + fridge.w - 0.5} y={76} z={fridge.z + 2} w={1.2} h={1.6} d={fridge.d - 4} color="#4f545c" roughness={0.35} />
        {/* Maniglie verticali */}
        <BoxCm x={fridge.x + fridge.w} y={90} z={fridge.z + fridge.d - 10} w={3.2} h={42} d={2.5} color="#42464c" roughness={0.28} metalness={0.75} />
        <BoxCm x={fridge.x + fridge.w} y={32} z={fridge.z + fridge.d - 10} w={3.2} h={28} d={2.5} color="#42464c" roughness={0.28} metalness={0.75} />
      </group>

      {/* ================================================================= */}
      {/* TAVOLO COMPATTO libero lato sinistro + 2 sedie                    */}
      {/* (mantiene libero il passaggio 129 cm verso portafinestra 75 cm)   */}
      {/* ================================================================= */}
      <group>
        {/* Piano tavolo rovere */}
        <BoxCm x={table.x} y={table.h - 3.5} z={table.z} w={table.w} h={3.5} d={table.d} color="#b78f63" roughness={0.48} />
        {/* 4 gambe snelle */}
        {[
          [table.x + 4, table.z + 4],
          [table.x + table.w - 8, table.z + 4],
          [table.x + 4, table.z + table.d - 8],
          [table.x + table.w - 8, table.z + table.d - 8],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={table.h - 3.5} d={4} color="#2c2f35" roughness={0.4} metalness={0.5} />
        ))}

        {/* Sedia Nord */}
        <group>
          <BoxCm x={table.x + 18} y={44} z={table.z - 22} w={38} h={3.5} d={36} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 18} y={47} z={table.z - 22} w={38} h={34} d={3.5} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 20} y={0} z={table.z - 20} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z - 20} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 20} y={0} z={table.z + 9} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + 9} w={3} h={44} d={3} color="#2c2f35" />
        </group>

        {/* Sedia Sud */}
        <group>
          <BoxCm x={table.x + 18} y={44} z={table.z + table.d - 14} w={38} h={3.5} d={36} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 18} y={47} z={table.z + table.d + 18.5} w={38} h={34} d={3.5} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 20} y={0} z={table.z + table.d - 12} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + table.d - 12} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 20} y={0} z={table.z + table.d + 17} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + table.d + 17} w={3} h={44} d={3} color="#2c2f35" />
        </group>
      </group>
    </group>
  );
}
