"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ELEMENTS,
  ELEMENT_COLOR,
  ELEMENT_JUTSU,
  ELEMENT_LABEL,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  SKIN_TONES,
  VILLAGES,
  type Element,
  type Look,
} from "@/lib/game/constants";
import { bakeHumanoid } from "@/lib/game/art";
import { playerSpec } from "@/lib/game/sprites";
import { createCharacter } from "@/lib/client";
import { newSave, type SaveData } from "@/lib/game/engine";
import { Crest, ElementGlyph } from "./ui";

export default function CreateScreen({ onBack, onCreated }: { onBack: () => void; onCreated: (id: string, save: SaveData) => void }) {
  const [name, setName] = useState("");
  const [look, setLook] = useState<Look>({ village: "konoha", hair: "espetado", hairColor: HAIR_COLORS[0], eyeColor: EYE_COLORS[0], skin: SKIN_TONES[1] });
  const [els, setEls] = useState<Element[]>(["fogo", "raio"]);
  const [dir, setDir] = useState(0);
  const [frame, setFrame] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);

  const sheet = useMemo(() => {
    if (typeof document === "undefined") return null;
    return bakeHumanoid(playerSpec(look, "genin"));
  }, [look]);

  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f === 0 ? 1 : f === 1 ? 0 : 0)), 520);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const c = cv.current;
    if (!c || !sheet) return;
    const g = c.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(sheet.canvas, frame * 32, dir * 32, 32, 32, 0, 0, c.width, c.height);
  }, [sheet, dir, frame]);

  function toggleEl(e: Element) {
    setEls((cur) => {
      if (cur.includes(e)) return cur.filter((x) => x !== e);
      if (cur.length >= 2) return [cur[1], e];
      return [...cur, e];
    });
  }

  const nameOk = /^[A-Za-zÀ-ÿ]+( [A-Za-zÀ-ÿ]+)*$/.test(name.trim()) && name.trim().length >= 3 && name.trim().length <= 20;

  async function submit() {
    setErr("");
    if (!nameOk) return setErr("O nome precisa ter de 3 a 20 letras (só letras e espaços).");
    if (els.length !== 2) return setErr("Escolha exatamente 2 elementos.");
    setBusy(true);
    try {
      const save = newSave(name.trim(), look, [els[0], els[1]]);
      const id = await createCharacter(save);
      onCreated(id, save);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao criar o shinobi.");
      setBusy(false);
    }
  }

  const village = VILLAGES.find((v) => v.id === look.village)!;

  return (
    <main className="create-root">
      <div className="title-bg dim" />
      <div className="title-shade" />
      <section className="create-card">
        <header>
          <button className="btn btn-ghost" onClick={onBack}>← Voltar</button>
          <h2>Forje seu shinobi</h2>
        </header>

        <div className="create-grid">
          <div className="preview">
            <div className="preview-stage" style={{ ["--accent" as string]: village.accent }}>
              <canvas ref={cv} width={256} height={256} className="pixel" />
              <div className="preview-shadow" />
            </div>
            <div className="preview-dirs">
              {["↓", "←", "→", "↑"].map((a, i) => (
                <button key={i} className={dir === i ? "on" : ""} onClick={() => setDir(i)}>{a}</button>
              ))}
            </div>
            <div className="preview-info">
              <Crest village={look.village} size={34} />
              <div>
                <strong>{name.trim() || "Seu nome"}</strong>
                <small>{village.country} · Aluno · Nv 8</small>
              </div>
            </div>
          </div>

          <div className="fields">
            <label className="field">
              <span>Nome</span>
              <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Kaito Uzumaki" spellCheck={false} autoFocus />
            </label>

            <div className="field">
              <span>Vila</span>
              <div className="village-row">
                {VILLAGES.map((v) => (
                  <button key={v.id} className={`village-btn${look.village === v.id ? " on" : ""}`} onClick={() => setLook({ ...look, village: v.id })} title={v.desc}>
                    <Crest village={v.id} size={34} />
                    <small>{v.country.replace("Vila da ", "").replace("Vila do ", "")}</small>
                  </button>
                ))}
              </div>
              <p className="hint">{village.desc}</p>
            </div>

            <div className="field">
              <span>Cabelo</span>
              <div className="chip-row">
                {HAIR_STYLES.map((h) => (
                  <button key={h.id} className={`chip${look.hair === h.id ? " on" : ""}`} onClick={() => setLook({ ...look, hair: h.id })}>{h.label}</button>
                ))}
              </div>
              <div className="swatches">
                {HAIR_COLORS.map((c) => (
                  <button key={c} className={look.hairColor === c ? "on" : ""} style={{ background: c }} onClick={() => setLook({ ...look, hairColor: c })} aria-label={c} />
                ))}
              </div>
            </div>

            <div className="field two">
              <div>
                <span>Olhos</span>
                <div className="swatches">
                  {EYE_COLORS.map((c) => (
                    <button key={c} className={look.eyeColor === c ? "on" : ""} style={{ background: c }} onClick={() => setLook({ ...look, eyeColor: c })} aria-label={c} />
                  ))}
                </div>
              </div>
              <div>
                <span>Pele</span>
                <div className="swatches">
                  {SKIN_TONES.map((c) => (
                    <button key={c} className={look.skin === c ? "on" : ""} style={{ background: c }} onClick={() => setLook({ ...look, skin: c })} aria-label={c} />
                  ))}
                </div>
              </div>
            </div>

            <div className="field">
              <span>Dois elementos iniciais <em>({els.length}/2)</em></span>
              <div className="element-row">
                {ELEMENTS.map((e) => (
                  <button key={e} className={`element-btn${els.includes(e) ? " on" : ""}`} onClick={() => toggleEl(e)} style={{ ["--c" as string]: ELEMENT_COLOR[e] }}>
                    <ElementGlyph el={e} size={42} dim={!els.includes(e)} />
                    <b>{ELEMENT_LABEL[e]}</b>
                  </button>
                ))}
              </div>
              <p className="hint">
                {els.length === 2
                  ? `${ELEMENT_JUTSU[els[0]].name} e ${ELEMENT_JUTSU[els[1]].name}. Dominando os dois, você libera a fusão deles.`
                  : "Escolha 2: eles definem seus jutsus iniciais e as fusões que você libera primeiro."}
              </p>
            </div>

            {err && <p className="err">{err}</p>}
            <button className="btn btn-big" disabled={busy} onClick={submit}>
              {busy ? "Gravando no pergaminho…" : <><span className="kj">火</span> Começar a jornada em Konoha</>}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
