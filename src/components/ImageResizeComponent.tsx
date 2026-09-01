import { NodeViewWrapper } from '@tiptap/react';
import React, { useRef, useState, useEffect } from 'react';
import { RotateCw } from 'lucide-react';

export const ImageResizeComponent = (props: any) => {
  const { node, updateAttributes, selected } = props;
  const { src, width, rotation } = node.attrs;
  
  const imgRef = useRef<HTMLImageElement>(null);
  const [isInteracting, setIsInteracting] = useState(false);

  const handleRotate = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!imgRef.current) return;
      const rect = imgRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      
      const dx = moveEvent.clientX - cx;
      const dy = moveEvent.clientY - cy;
      let angle = Math.atan2(dy, dx) * (180 / Math.PI);
      
      angle -= 90;
      if (angle < 0) angle += 360;
      
      updateAttributes({ rotation: Math.round(angle) });
    };
    
    const onMouseUp = () => {
      setIsInteracting(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    
    setIsInteracting(true);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleResize = (e: React.MouseEvent, corner: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const onMouseMove = (moveEvent: MouseEvent) => {
       if (!imgRef.current) return;
       const rect = imgRef.current.getBoundingClientRect();
       const cx = rect.left + rect.width / 2;
       const cy = rect.top + rect.height / 2;
       
       const angle = (rotation * Math.PI) / 180;
       const cos = Math.cos(-angle);
       const sin = Math.sin(-angle);
       
       const dx = moveEvent.clientX - cx;
       const dy = moveEvent.clientY - cy;
       
       const rotatedX = dx * cos - dy * sin;
       
       let newWidth = Math.abs(rotatedX) * 2;
       if (newWidth < 50) newWidth = 50;
       
       updateAttributes({ width: Math.round(newWidth) });
    };
    
    const onMouseUp = () => {
      setIsInteracting(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    
    setIsInteracting(true);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  return (
    <NodeViewWrapper 
      className={`relative inline-block my-4 mx-auto ${selected ? 'z-10' : ''}`}
      style={{ width: width ? `${width}px` : 'auto', transform: `rotate(${rotation || 0}deg)` }}
    >
      <img 
        ref={imgRef}
        src={src} 
        className={`max-w-full block rounded-lg ${selected ? 'outline outline-2 outline-[var(--azure)]' : ''}`}
        style={{ pointerEvents: isInteracting ? 'none' : 'auto' }}
        draggable={false}
      />
      
      {selected && (
        <div className="absolute inset-0 pointer-events-none print:hidden">
          {/* Resize Handles */}
          <div 
            className="absolute top-0 left-0 w-3.5 h-3.5 bg-[var(--violet)] border-2 border-[var(--panel-solid)] rounded-full -translate-x-1.5 -translate-y-1.5 cursor-nwse-resize pointer-events-auto shadow-sm"
            onMouseDown={(e) => handleResize(e, 'tl')}
          />
          <div 
            className="absolute top-0 right-0 w-3.5 h-3.5 bg-[var(--violet)] border-2 border-[var(--panel-solid)] rounded-full translate-x-1.5 -translate-y-1.5 cursor-nesw-resize pointer-events-auto shadow-sm"
            onMouseDown={(e) => handleResize(e, 'tr')}
          />
          <div 
            className="absolute bottom-0 left-0 w-3.5 h-3.5 bg-[var(--violet)] border-2 border-[var(--panel-solid)] rounded-full -translate-x-1.5 translate-y-1.5 cursor-nesw-resize pointer-events-auto shadow-sm"
            onMouseDown={(e) => handleResize(e, 'bl')}
          />
          <div 
            className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[var(--violet)] border-2 border-[var(--panel-solid)] rounded-full translate-x-1.5 translate-y-1.5 cursor-nwse-resize pointer-events-auto shadow-sm"
            onMouseDown={(e) => handleResize(e, 'br')}
          />
          
          {/* Rotation Handle */}
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
            <div className="w-[2px] h-4 bg-[var(--azure)]" />
            <div 
              className="w-7 h-7 bg-[var(--panel-solid)] rounded-full shadow-md border border-[var(--border)] flex items-center justify-center cursor-grab active:cursor-grabbing text-[var(--text)] hover:text-[var(--azure)] hover:border-[var(--azure)] transition-colors"
              onMouseDown={handleRotate}
            >
              <RotateCw size={14} />
            </div>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
};
