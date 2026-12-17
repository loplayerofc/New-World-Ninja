import { ELEMENT_LABEL, type Element, type Look } from "./constants";
export const BASIC_SLOTS = [0,8,9,5];
export const COMBO_SLOTS = [1,2,10,11,12,13,3,4];
export const HOTKEYS: Record<string, number> = {"1":0,"2":8,"3":9,"4":5,"5":1,"6":2,"7":10,"8":11,"9":12,"0":13,r:3,f:4,g:6,v:7};
export const slotKey = (slot: number) => Object.keys(HOTKEYS).find(k=>HOTKEYS[k]===slot)?.toUpperCase() ?? "";
export const comboSkill = (slot: number, elements: [Element, Element]) => {
  const i=COMBO_SLOTS.indexOf(slot);
  if (i<0) return null;
  const stage=Math.floor(i/2), el=elements[i%2];
  const names: Record<Element,string[]> = {
    fogo:["Brasa","Bola de fogo","Chama concentrada","Tempestade de fogo"],
    agua:["Jato de água","Onda cortante","Turbilhão","Dilúvio"],
    vento:["Rajada","Lâmina de vento","Vendaval","Ciclone"],
    terra:["Espinho","Muralha de pedra","Impacto sísmico","Terremoto"],
    raio:["Faísca","Descarga","Corrente elétrica","Tempestade elétrica"],
    yin:["Sombra","Pulso sombrio","Prisão das sombras","Eclipse"],
    yang:["Luz vital","Pulso vital","Onda de chakra","Explosão vital"]
  };
  return { el, stage, name: names[el][stage], desc: ELEMENT_LABEL[el], cost:[8,12,18,25][stage], cd:[2400,3600,5200,7600][stage], mult:[1.35,1.8,2.35,3][stage] };
};
export const ACCESSORIES = [
  {id:"band", name:"Faixa azul", cost:180, color:"#587acc"},
  {id:"scarf", name:"Cachecol vermelho", cost:320, color:"#bd3047"},
  {id:"earring", name:"Brinco dourado", cost:450, color:"#ffcf59"},
] as const;
export type Accessory = typeof ACCESSORIES[number]["id"];
export const owned = (look: Look, id: Accessory) => look.wardrobe?.includes(id) ?? false;
