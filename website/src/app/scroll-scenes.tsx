"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function ScrollScenes() {
  useEffect(() => {
    let context: gsap.Context | undefined;
    const frame = requestAnimationFrame(() => {
      const root = document.querySelector<HTMLElement>(".reference-site");
      if (!root) return;

      context = gsap.context(() => {
      const motion = gsap.matchMedia();
      const refresh = () => ScrollTrigger.refresh();

      motion.add({ desktop: "(min-width: 701px) and (prefers-reduced-motion: no-preference)", mobile: "(max-width: 700px) and (prefers-reduced-motion: no-preference)" }, (match) => {
        const desktop = Boolean(match.conditions?.desktop);
        const hero = root.querySelector<HTMLElement>(".reference-hero");
        const heroPhoto = root.querySelector<HTMLElement>(".reference-hero-photo");
        const heroCopy = root.querySelector<HTMLElement>(".reference-hero-copy");
        const captions = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".hero-caption"));

        if (captions.length) {
          gsap.fromTo(captions, { x: desktop ? 90 : 0, autoAlpha: 0 }, {
            x: 0,
            autoAlpha: 1,
            duration: 0.8,
            delay: 0.18,
            stagger: 0.12,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
          });
        }

        if (hero && heroPhoto && heroCopy) {
          const heroExit = gsap.timeline({
            scrollTrigger: { id: "gathering-hero-exit", trigger: hero, start: "bottom bottom", end: "bottom top", scrub: 0.55, invalidateOnRefresh: true },
          });
          heroExit.to(heroPhoto, { scale: 1.1, yPercent: desktop ? 8 : 3, transformOrigin: desktop ? "70% 30%" : "60% 30%" }, 0)
            .to(heroCopy, { y: () => -window.innerHeight * (desktop ? 0.19 : 0.09) }, 0);
          captions.forEach((caption, index) => heroExit.to(caption, { y: () => -window.innerHeight * (desktop ? 0.12 + index * 0.04 : 0.06 + index * 0.03), x: 0 }, 0));
        }

        gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-motion='rise']")).forEach((element) => {
          gsap.fromTo(element, { y: 38, clipPath: "inset(0 0 100% 0)" }, {
            y: 0,
            clipPath: "inset(0 0 -8% 0)",
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform,clipPath",
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          });
        });

        const purposeRows = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".purpose-row"));
        purposeRows.forEach((row) => {
          const question = row.children[1];
          const answer = row.children[3];
          gsap.fromTo(question, { x: desktop ? -54 : -24, autoAlpha: 0.3 }, { x: 0, autoAlpha: 1, ease: "power2.out", scrollTrigger: { trigger: row, start: "top 82%", end: "top 45%", scrub: 0.5 } });
          gsap.fromTo(answer, { x: desktop ? 54 : 24, autoAlpha: 0.25 }, { x: 0, autoAlpha: 1, ease: "power2.out", scrollTrigger: { trigger: row, start: "top 76%", end: "top 43%", scrub: 0.5 } });
          gsap.fromTo(row.querySelector(".purpose-arrow"), { rotation: -35, scale: 0.7 }, { rotation: 0, scale: 1, ease: "power2.out", scrollTrigger: { trigger: row, start: "top 78%", end: "top 42%", scrub: 0.5 } });
        const purposeStage = root.querySelector<HTMLElement>(".purpose-stage");
        const waveBars = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".purpose-wave i"));
        if (purposeStage && waveBars.length) {
          const setBars = waveBars.map((bar) => gsap.quickSetter(bar, "scaleY"));
          ScrollTrigger.create({
            id: "gathering-purpose-waveform",
            trigger: purposeStage,
            start: "top 85%",
            end: "bottom 30%",
            scrub: true,
            onUpdate: (instance) => {
              setBars.forEach((setBar, index) => {
                const swell = Math.sin(Math.PI * instance.progress);
                setBar(0.45 + swell * (0.35 + Math.abs(Math.sin(index * 0.48 + instance.progress * 14)) * 0.55));
              });
            },
          });
        }
        });

        const experienceSection = root.querySelector<HTMLElement>(".experience-section");
        const experienceHold = root.querySelector<HTMLElement>(".experience-hold");
        const experienceTrack = root.querySelector<HTMLElement>(".experience-track");
        const experienceCards = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".experience-card"));
        if (desktop && experienceSection && experienceHold && experienceTrack && experienceCards.length) {
          const travel = () => Math.max(0, experienceTrack.scrollWidth - experienceHold.clientWidth);
          const trackTimeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              id: "gathering-experiences-horizontal",
              trigger: experienceHold,
              start: "top 92px",
              end: () => `+=${Math.max(1, Math.round(travel()))}`,
              pin: experienceHold,
              scrub: 0.65,
              invalidateOnRefresh: true,
              anticipatePin: 1,
            },
          });
          trackTimeline.to(experienceTrack, { x: () => -travel(), duration: 1 });
          const progressLine = root.querySelector<HTMLElement>(".experience-progress i");
          if (progressLine) trackTimeline.fromTo(progressLine, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
          experienceCards.forEach((card, index) => {
            const photo = card.querySelector<HTMLElement>(".experience-photo");
            if (photo) gsap.fromTo(photo, { backgroundPositionX: "58%" }, { backgroundPositionX: "50%", ease: "none", scrollTrigger: { trigger: card, containerAnimation: trackTimeline, start: "left right", end: "left 35%", scrub: true } });
            const previous = experienceCards[index - 1];
            if (previous) gsap.fromTo(previous, { scale: 1, rotation: 0, filter: "brightness(1)" }, { scale: 0.94, rotation: -1.2, filter: "brightness(.74)", ease: "none", scrollTrigger: { trigger: card, containerAnimation: trackTimeline, start: "left right", end: "left 22%", scrub: true } });
          });
        } else if (experienceHold && experienceTrack) {
          gsap.set(experienceTrack, { clearProps: "transform" });
        }

        const cards = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(".process-card"));
        cards.slice(0, -1).forEach((card, index) => {
          const next = cards[index + 1];
          gsap.fromTo(card, { scale: 1, filter: "brightness(1)" }, {
            scale: desktop ? 0.93 : 0.96,
            filter: "brightness(.72)",
            ease: "none",
            scrollTrigger: { id: `gathering-process-stack-${index}`, trigger: next, start: "top 82%", end: "top 110px", scrub: true, invalidateOnRefresh: true },
          });
        });

        const cta = root.querySelector<HTMLElement>(".reference-cta");
        const ctaPhoto = root.querySelector<HTMLElement>(".reference-cta-photo");
        if (cta && ctaPhoto) {
          const side = desktop ? 17 : 3;
          gsap.fromTo(ctaPhoto, { clipPath: `inset(${desktop ? 16 : 9}% ${side}% ${desktop ? 16 : 9}% ${side}% round 28px)`, scale: 1.22 }, {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            scale: 1,
            ease: "none",
            scrollTrigger: { id: "gathering-cta-open", trigger: cta, start: "top 88%", end: "top 8%", scrub: 0.65, invalidateOnRefresh: true },
          });
          gsap.fromTo(cta.querySelector("h2"), { y: 30, clipPath: "inset(0 0 100% 0)" }, { y: 0, clipPath: "inset(0 0 -10% 0)", ease: "power2.out", scrollTrigger: { trigger: cta, start: "top 60%", end: "top 20%", scrub: 0.55 } });
        }

        requestAnimationFrame(refresh);
        window.addEventListener("load", refresh, { once: true });
        return () => window.removeEventListener("load", refresh);
      });

      return () => motion.revert();
      }, root);
    });

    return () => {
      cancelAnimationFrame(frame);
      context?.revert();
    };
  }, []);

  return null;
}