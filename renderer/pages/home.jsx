import React, { useState, useRef, useEffect } from 'react';

export default function FigmaCanvas() {
  const [viewport, setViewport] = useState({ scale: 1, x: 0, y: 0 });
  const containerRef = useRef(null);
  
  // Состояние для процесса соединения (хранит ID первого выбранного куба)
  const [linkSource, setLinkSource] = useState(null);

  const [elements, setElements] = useState([
    { id: 1, x: 100, y: 100, type: 'button', text: '1', syncWith: 2 },
    { id: 2, x: 400, y: 300, type: 'panel', title: '2', syncWith: null },
    { id: 3, x: 600, y: 100, type: 'panel', title: '3', syncWith: null },
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      setViewport(prev => {
        const nextScale = Math.min(Math.max(prev.scale * (1 + delta), 0.1), 5);
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: e.clientX - (e.clientX - prev.x) * ratio,
          y: e.clientY - (e.clientY - prev.y) * ratio
        };
      });
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  // Система соединения (Linking)
  const handleConnect = (id) => {
    if (linkSource === null) {
      setLinkSource(id); 
    } else if (linkSource === id) {
      setLinkSource(null); 
    } else {
      // Создаем связь
      setElements(prev => prev.map(el => 
        el.id === linkSource ? { ...el, syncWith: id } : el
      ));
      setLinkSource(null); 
    }
  };

  const unlinkElement = (e, id) => {
    e.stopPropagation(); // Чтобы не сработал драг
    setElements(prev => prev.map(el => 
      el.id === id ? { ...el, syncWith: null } : el
    ));
  };

  const startDrag = (e, id) => {
    e.stopPropagation();
    const startPos = { x: e.clientX, y: e.clientY };
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const onMove = (moveEvent) => {
      const dx = (moveEvent.clientX - startPos.x) / viewport.scale;
      const dy = (moveEvent.clientY - startPos.y) / viewport.scale;

      if (id === 'canvas') {
        setViewport(prev => ({ ...prev, x: prev.x + dx * viewport.scale, y: prev.y + dy * viewport.scale }));
      } else {
        setElements(prev => prev.map(el => 
          el.id === id ? { ...el, x: el.x + dx, y: el.y + dy } : el
        ));
      }
      startPos.x = moveEvent.clientX;
      startPos.y = moveEvent.clientY;
    };

    const onUp = () => {
      target.releasePointerCapture(e.pointerId);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
    };

    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
  };

  const renderConnections = () => {
    return elements.map(el => {
      if (el.syncWith) {
        const target = elements.find(t => t.id === el.syncWith);
        if (!target) return null;

        const x1 = el.x + 60;
        const y1 = el.y + 60;
        const x2 = target.x + 60;
        const y2 = target.y + 60;

        return (
          <line 
            key={`line-${el.id}`}
            x1={x1} y1={y1} x2={x2} y2={y2} 
            stroke={el.id === linkSource ? "#ff0000" : "#007AFF"} 
            strokeWidth="3" 
            strokeDasharray="6"
            style={{ opacity: 0.6 }}
          />
        );
      }
      return null;
    });
  };

  return (
    <div ref={containerRef} style={styles.container}>
      <div style={{
        ...styles.viewport,
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})`
      }}>
        <div id="grid" onPointerDown={(e) => startDrag(e, 'canvas')} style={styles.grid} />

        <svg style={styles.svgLayer}>
          {renderConnections()}
        </svg>
        
        {elements.map((el) => (
          <div 
            key={el.id}
            onClick={() => linkSource !== null && handleConnect(el.id)}
            style={{
              ...styles.cube,
              transform: `translate(${el.x}px, ${el.y}px)`,
              backgroundColor: el.type === 'button' ? '#007AFF' : '#1e1e1e',
              outline: linkSource === el.id ? '4px solid #ff4444' : (el.syncWith ? '2px solid #0dff00' : 'none'),
              border: '1px solid #444',
              zIndex: linkSource === el.id ? 100 : 10
            }}
          >
            {el.syncWith && (
              <div style={styles.unlinkIndicator} onClick={(e) => unlinkElement(e, el.id)}>
                гудбай
              </div>
            )}

            <div 
              style={{...styles.connectPort, backgroundColor: linkSource === el.id ? '#ff4444' : '#007AFF'}} 
              onClick={(e) => { e.stopPropagation(); handleConnect(el.id); }}
            />

            <div 
              style={styles.dragHandle} 
              onPointerDown={(e) => startDrag(e, el.id)}
            />
            
            {el.type === 'button' ? <span>{el.text}</span> : <div>{el.title}</div>}
          </div>
        ))}
      </div>

      <div style={styles.hud}>
        <b>EventsFlow - Made in AtomGlide Develop</b><br/>
        Zoom: {Math.round(viewport.scale * 100)}% | 
        {linkSource ? " SELECT TARGET NODE" : " READY"}
      </div>
    </div>
  );
}

const styles = {
  container: { width: '100vw', height: '100vh', backgroundColor: '#0a0a0a', overflow: 'hidden', position: 'relative', touchAction: 'none', color: 'white', fontFamily: 'system-ui' },
  viewport: { position: 'absolute', inset: 0, transformOrigin: '0 0' },
  grid: { position: 'absolute', width: '2000%', height: '2000%', left: '-1000%', top: '-1000%', backgroundImage: 'radial-gradient(#222 1px, transparent 1px)', backgroundSize: '40px 40px', cursor: 'grab' },
  svgLayer: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible', zIndex: 5 },
  cube: { position: 'absolute', width: 120, height: 120, borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', cursor: 'default', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', transition: 'outline 0.2s' },
  dragHandle: { backgroundColor: '#ff4444', width: '24px', height: '24px', borderRadius: '100px', position: 'absolute', top: '-12px', cursor: 'grab', border: '2px solid #0a0a0a' },
  connectPort: { width: '16px', height: '16px', borderRadius: '50%', position: 'absolute', bottom: '-8px', cursor: 'pointer', border: '2px solid #fff', zIndex: 20 },
  unlinkIndicator: { position: 'absolute', top: '130px', left: '50%', transform: 'translateX(-50%)', backgroundColor: '#ff4444', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '9px', cursor: 'pointer', fontWeight: '900' },
  hud: { position: 'absolute', bottom: 20, left: 20, padding: 12, background: '#1e1e1e', borderRadius: 8, fontSize: 12, border: '1px solid #333', zIndex: 1000 }
};

// EventsFlow - Made in AtomGlide Develop - Next.JS - 2026