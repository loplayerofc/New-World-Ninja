import { useEffect, useRef, useState } from "react";
import { ACCESSORIES, owned } from "@/lib/game/combo";
import { HAIR_STYLES, HAIR_COLORS } from "@/lib/game/constants";
import { classicPlayer } from "@/lib/game/classicPlayer";
import type { GameEngine } from "@/lib/game/engine";
import { PanelFrame } from "./ui";
export default function Wardrobe({eng,onClose,onSave}:{eng:GameEngine;onClose:()=>void;onSave:()=>void}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [rev,refresh]=useState(0);
  const [message,setMessage]=useState("");
  const look=eng.save.look;
  const change=()=>{refresh(n=>n+1);onSave();};
  useEffect(()=>{
    const s=classicPlayer(look,eng.save.rank,eng.dj.id),g=canvas.current?.getContext("2d");
    if(s&&g){g.imageSmoothingEnabled=false;g.clearRect(0,0,64,64);g.drawImage(s.canvas,0,0,64,64,0,0,64,64);}
  },[eng,look,rev]);
  return <PanelFrame title="Guarda-roupa" onClose={onClose} width={650}><div className="wardrobe">
    <div className="wardrobe-preview"><canvas ref={canvas} width={64} height={64}/><b>{eng.save.name}</b><span>{eng.save.ryo} ryo</span></div>
    <div><h3>Cabelo</h3><div className="chip-row">{HAIR_STYLES.map(h=><button className={`chip${look.hair===h.id?" on":""}`} key={h.id} onClick={()=>{look.hair=h.id;change()}}>{h.label}</button>)}</div>
    <div className="swatches">{HAIR_COLORS.map(c=><button key={c} aria-label={c} className={look.hairColor===c?"on":""} style={{background:c}} onClick={()=>{look.hairColor=c;change()}}/>)}</div>
    <h3>Acessórios</h3><p className="hint">Compre com ryo. As peças ficam na sua coleção e não alteram seus atributos.</p>
    <button className="btn-mini" onClick={()=>{eng.accessory(null);change()}}>Sem acessório</button>
    {ACCESSORIES.map(a=><div className="wardrobe-item" key={a.id}><i style={{background:a.color}}/><div><b>{a.name}</b><small>{owned(look,a.id)?"Na coleção":a.cost+" ryo"}</small></div><button className="btn-mini" disabled={look.accessory===a.id||(!owned(look,a.id)&&eng.save.ryo<a.cost)} onClick={()=>{if(eng.accessory(a.id)){setMessage(a.name+" equipado");change()}}}>{look.accessory===a.id?"Equipado":owned(look,a.id)?"Equipar":"Comprar"}</button></div>)}
    <p aria-live="polite">{message}</p></div></div></PanelFrame>
}
