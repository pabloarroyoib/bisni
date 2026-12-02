'use client'

import Image from 'next/image'
import { PortableText, type PortableTextComponents } from '@portabletext/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { MultilineText } from '@/components/multiline-text'
import { Reveal } from '@/components/reveal'
import type { AboutContent } from '@/lib/home-content'

/**
 * Tres marcos fijos en pantalla: el frontal nítido y dos detrás, más chicos y
 * difuminados. Las posiciones no cambian nunca; lo único que cambia son las clases
 * de las capas que están dentro de cada marco.
 */
const FRAMES = [
  { x: '-8%', y: '2%', scale: 1, blur: 0, opacity: 1, zIndex: 3 },
  { x: '8%', y: '-5%', scale: 0.88, blur: 2, opacity: 0.95, zIndex: 2 },
  { x: '24%', y: '-12%', scale: 0.76, blur: 5, opacity: 0.8, zIndex: 1 },
]

const ROTATION_MS = 1800

/**
 * Render de la misión: párrafos con énfasis y enlaces. Es Portable Text mínimo,
 * sin imágenes ni encabezados, para que el texto siga siendo una entrada de la
 * sección y no un artículo.
 */
const missionComponents: PortableTextComponents = {
  block: {
    normal: ({children}) => <p>{children}</p>,
  },
  marks: {
    strong: ({children}) => <strong>{children}</strong>,
    em: ({children}) => <em>{children}</em>,
    link: ({children, value}) => {
      const href = typeof value?.href === 'string' ? value.href : ''
      if (!href) return <>{children}</>
      const external = /^https?:/i.test(href)

      return (
        <a
          href={href}
          {...(external ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
        >
          {children}
        </a>
      )
    },
  },
}

export function AboutSection({ content }: { content: AboutContent }) {
  const { slides } = content
  const total = slides.length
  const visualRef = useRef<HTMLDivElement>(null)

  // La rotación no arranca hasta que las fotos están: una capa sin imagen es un
  // marco vacío a mitad del fundido, y en una carga fría o lenta eso se veía como
  // un carrusel congelado entre dos fotos. Mientras falte alguna, el CSS deja las
  // animaciones en pausa (`.about-visual` sin `is-ready`), paradas en el primer
  // pintado: la primera foto opaca, su subtítulo y su punto activo. Una imagen
  // que falla también cuenta como cargada: nunca queda esperando para siempre.
  const [ready, setReady] = useState(false)
  const pendingRef = useRef(new Set(slides.map((_, index) => index)))

  const markLoaded = (index: number) => {
    if (pendingRef.current.delete(index) && pendingRef.current.size === 0) {
      setReady(true)
    }
  }

  useEffect(() => {
    const visual = visualRef.current
    if (!visual) return
    // Una imagen ya completa (caché del navegador) no dispara `onLoad`: contarla al montar.
    for (const layer of visual.querySelectorAll<HTMLElement>('.about-layer[data-about-index]')) {
      const img = layer.querySelector('img')
      const index = Number(layer.dataset.aboutIndex)
      if (img?.complete && pendingRef.current.delete(index) && pendingRef.current.size === 0) {
        setReady(true)
      }
    }
  }, [])

  // El ciclo es de 3 posiciones: el schema valida `min/max: 3` y `resolveHomeContent`
  // siempre devuelve tres slides, así que el `--about-cycle` del CSS no se desalinea.
  const cycleMs = total * ROTATION_MS

  // Desfase negativo: la animación arranca ya avanzada, así cada capa cae en su
  // turno desde el primer pintado y nunca se ve de más el estado oculto del 0%.
  const delayFor = (slot: number) => `${slot * ROTATION_MS - cycleMs}ms`

  // Salta al punto elegido moviendo la misma animación CSS en capas, subtítulos y
  // puntos: no hay estado de React que pueda quedar desincronizado del dibujo.
  const goTo = (index: number) => {
    const visual = visualRef.current
    if (!visual) return

    const target = index * ROTATION_MS
    for (const element of visual.querySelectorAll<HTMLElement>('.about-layer, .about-caption, .about-dot')) {
      for (const animation of element.getAnimations()) {
        animation.currentTime = target
      }
    }
  }

  return (
    <section className="about" id="nosotros" aria-labelledby="nosotros-titulo">
      {/* El kicker abre la sección desde el borde izquierdo, como en Servicios,
          Blog y Contacto; si quedara dentro de `.about-content` arrancaría a la
          altura de la segunda columna. */}
      <Reveal className="about-kicker-reveal">
        <p className="section-kicker">{content.kicker}</p>
      </Reveal>

      <div className={`about-visual${ready ? ' is-ready' : ''}`} role="group" aria-label="Imágenes de Nosotros" ref={visualRef}>
        <div className="about-stage">
          {FRAMES.map((frame, frameIndex) => {
            const isFront = frameIndex === 0

            return (
              <figure
                key={frameIndex}
                className="about-frame"
                aria-hidden={!isFront}
                style={
                  {
                    '--frame-x': frame.x,
                    '--frame-y': frame.y,
                    '--frame-s': frame.scale,
                    filter: frame.blur > 0 ? `blur(${frame.blur}px)` : undefined,
                    opacity: frame.opacity,
                    zIndex: frame.zIndex,
                  } as CSSProperties
                }
              >
                <div className="about-frame-inner">
                  {/* Las tres imágenes quedan montadas y cada una lleva su desfase:
                      el marco frontal muestra la que toca y los de atrás van una y
                      dos posiciones adelantadas. */}
                  {slides.map((slide, index) => (
                    <div
                      key={`${index}-${slide.src}`}
                      className={`about-layer about-layer-${slide.isLogo ? 'logo' : 'photo'}`}
                      /* El índice viaja en la capa, no en el `<Image>`: los props
                         `data-*` no forman parte de la API documentada de next/image
                         y su render de cliente los descarta mientras el SSR los
                         escribe en el HTML, lo que rompía la hidratación. */
                      data-about-index={index}
                      style={
                        {
                          '--about-delay': delayFor((index - frameIndex + total) % total),
                        } as CSSProperties
                      }
                    >
                      <Image
                        src={slide.src}
                        alt={isFront ? slide.alt : ''}
                        fill
                        sizes="(max-width: 900px) 72vw, 30vw"
                        preload={isFront && index === 0}
                        /* Las tres del marco frontal se piden ya: la rotación no
                           espera a que el navegador decida cargarlas. */
                        loading={isFront ? 'eager' : 'lazy'}
                        decoding="async"
                        /* Cargó o falló: la rotación arranca cuando las tres están
                           (o se dieron por vencidas), no cuando el CSS quiso. */
                        onLoad={() => markLoaded(index)}
                        onError={() => markLoaded(index)}
                        className="about-image"
                        style={slide.isLogo ? { objectFit: 'contain', padding: `${slide.pad ?? 14}%` } : undefined}
                      />
                    </div>
                  ))}
                </div>

                {/* Subtítulos: solo en el marco frontal, en capas que no se superponen. */}
                {isFront && (
                  <figcaption className="about-captions">
                    {slides.map((slide, index) => (
                      <div
                        key={`${index}-${slide.src}`}
                        className="about-caption"
                        style={{ '--about-delay': delayFor(index) } as CSSProperties}
                      >
                        <b>{slide.title}</b>
                      </div>
                    ))}
                  </figcaption>
                )}
              </figure>
            )
          })}
        </div>

        <div className="about-dots">
          {slides.map((slide, index) => (
            <button
              key={`${index}-${slide.src}`}
              type="button"
              className="about-dot"
              style={{ '--about-delay': delayFor(index) } as CSSProperties}
              aria-label={`Ir a la imagen ${index + 1} de ${total}`}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      </div>

      <div className="about-content">
        <Reveal>
          <h2 id="nosotros-titulo">
            <MultilineText text={content.title} />
          </h2>
        </Reveal>
        <Reveal className="about-mission-copy-reveal">
          <div className="about-mission-copy">
            <PortableText value={content.mission} components={missionComponents} />
          </div>
        </Reveal>
        <Reveal className="about-cta-reveal">
          <a className="button button-primary about-cta" href={content.cta.href}>
            {content.cta.label}
          </a>
        </Reveal>
      </div>
    </section>
  )
}
