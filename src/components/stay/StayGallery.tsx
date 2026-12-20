'use client';

import { useMemo, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import type { StayPhoto, StayRoom } from '@/content/stays';
import { StayIcon } from './StayIcon';
import { ShareButton } from './StayButtons';
import { closeOnBackdrop } from './StayDialog';
import { photoSrc, photoSrcSet } from './photo';
import s from './stay.module.css';

interface Shot {
  photo: StayPhoto;
  room: string;
  alt: string;
}

/**
 * The listing's photos: a strip to swipe on phones, five in a block on wider screens, and
 * behind both the photo tour, room by room, and a full-screen viewer.
 */
export function StayGallery({ title, cover, rooms }: { title: string; cover: StayPhoto[]; rooms: StayRoom[] }) {
  // Every photo once, room by room: the order of the tour and of the viewer.
  const shots = useMemo<Shot[]>(
    () =>
      rooms.flatMap((room) =>
        room.photos.map((photo, i) => ({
          photo,
          room: room.name,
          alt: photo.alt ?? (room.photos.length > 1 ? `${room.name}, photo ${i + 1} of ${room.photos.length}` : room.name),
        })),
      ),
    [rooms],
  );
  // The strip starts with the cover, then runs through the rest of the tour.
  const strip = useMemo(
    () => [...cover, ...shots.map((shot) => shot.photo).filter((photo) => !cover.some((c) => c.src === photo.src))],
    [cover, shots],
  );
  const altOf = (photo: StayPhoto) => shots.find((shot) => shot.photo.src === photo.src)?.alt ?? photo.alt ?? '';

  const tour = useRef<HTMLDialogElement>(null);
  const tourBody = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [slide, setSlide] = useState(0);
  const [shown, setShown] = useState(0);
  const [viewing, setViewing] = useState(false);
  const touchX = useRef<number | null>(null);

  function openTour(photo?: StayPhoto) {
    const body = tourBody.current;
    tour.current?.showModal();
    if (!body) return;
    const target = photo && body.querySelector(`[data-src="${CSS.escape(photo.src)}"]`);
    if (target) target.scrollIntoView({ block: 'center' });
    else body.scrollTop = 0;
  }

  function jumpTo(room: number) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tourBody.current
      ?.querySelector(`[data-room="${room}"]`)
      ?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function openViewer(photo: StayPhoto) {
    setShown(Math.max(0, shots.findIndex((shot) => shot.photo.src === photo.src)));
    setViewing(true);
    viewer.current?.showModal();
  }

  const go = (step: 1 | -1) => setShown((i) => Math.min(shots.length - 1, Math.max(0, i + step)));

  function onViewerKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
  }
  function onTouchStart(event: TouchEvent) {
    touchX.current = event.touches[0]?.clientX ?? null;
  }
  function onTouchEnd(event: TouchEvent) {
    const start = touchX.current;
    const end = event.changedTouches[0]?.clientX;
    touchX.current = null;
    if (start == null || end == null || Math.abs(end - start) < 40) return;
    go(end < start ? 1 : -1);
  }

  const current = viewing ? shots[shown] : undefined;
  const block = cover.length >= 5 ? cover.slice(0, 5) : cover.slice(0, 1);

  return (
    <div className={s.gallery}>
      {/* Phones */}
      <div className={s.strip}>
        <ul
          className={s.stripTrack}
          aria-label="Photos"
          onScroll={(event) => {
            const el = event.currentTarget;
            setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
        >
          {strip.map((photo) => (
            <li key={photo.src}>
              <button type="button" className={s.stripBtn} onClick={() => openTour(photo)}>
                <img
                  src={photoSrc(photo, 720)}
                  srcSet={photoSrcSet(photo)}
                  sizes="100vw"
                  alt={altOf(photo)}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </li>
          ))}
        </ul>
        <span className={s.stripCount} aria-hidden="true">
          {Math.min(slide + 1, strip.length)} / {strip.length}
        </span>
        <div className={s.stripTools}>
          <ShareButton title={title} round />
        </div>
      </div>

      {/* Wider screens */}
      <div className={`${s.mosaic} ${block.length === 1 ? s.mosaicOne : ''}`}>
        {block.map((photo, i) => (
          <button key={photo.src} type="button" className={s.shot} onClick={() => openTour(photo)}>
            <img
              src={photoSrc(photo, i === 0 ? 960 : 720)}
              srcSet={photoSrcSet(photo)}
              sizes={i === 0 ? '(min-width: 1280px) 560px, 50vw' : '(min-width: 1280px) 280px, 25vw'}
              alt={altOf(photo)}
              loading="lazy"
              decoding="async"
            />
          </button>
        ))}
        <button type="button" className={s.showAll} onClick={() => openTour()}>
          <StayIcon name="grid" />
          <span>Show all photos</span>
        </button>
      </div>

      <dialog ref={tour} className={`${s.dialog} ${s.full}`} aria-label="Photo tour">
        <div className={s.dlgBar}>
          <button type="button" className={s.iconBtn} aria-label="Close the photo tour" onClick={() => tour.current?.close()}>
            <StayIcon name="back" />
          </button>
          <ShareButton title={title} />
        </div>
        <div ref={tourBody} className={s.tour}>
          <div className={s.tourIn}>
            <h2 className={s.dlgTitle}>Photo tour</h2>
            <ul className={s.tourRooms}>
              {rooms.map((room, i) =>
                room.photos[0] ? (
                  <li key={room.name}>
                    <button type="button" className={s.tourRoomBtn} onClick={() => jumpTo(i)}>
                      <img src={photoSrc(room.photos[0], 320)} alt="" loading="lazy" decoding="async" />
                      <span>{room.name}</span>
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
            {rooms.map((room, i) => (
              <section key={room.name} className={s.tourRoom} data-room={i} aria-label={room.name}>
                <div className={s.tourHead}>
                  <h3 className={s.tourName}>{room.name}</h3>
                  {room.features && <p className={s.tourFeatures}>{room.features.join(' · ')}</p>}
                </div>
                <div className={s.tourPhotos}>
                  {room.photos.map((photo) => {
                    const wide = photo.w > photo.h;
                    return (
                      <button
                        key={photo.src}
                        type="button"
                        data-src={photo.src}
                        className={`${s.tourPhoto} ${wide ? s.tourWide : ''}`}
                        onClick={() => openViewer(photo)}
                      >
                        <img
                          src={photoSrc(photo, 720)}
                          srcSet={photoSrcSet(photo)}
                          sizes={wide ? '(min-width: 950px) 760px, 100vw' : '(min-width: 950px) 380px, 50vw'}
                          alt={altOf(photo)}
                          loading="lazy"
                          decoding="async"
                          style={wide ? { aspectRatio: `${photo.w} / ${photo.h}` } : undefined}
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </dialog>

      <dialog
        ref={viewer}
        className={s.viewer}
        aria-label="Photo viewer"
        onKeyDown={onViewerKey}
        onClose={() => setViewing(false)}
        onClick={closeOnBackdrop}
      >
        <div className={s.viewBar}>
          <button type="button" className={s.viewClose} onClick={() => viewer.current?.close()}>
            <StayIcon name="close" />
            <span>Close</span>
          </button>
          <span className={s.viewCount} aria-live="polite">
            {shown + 1} / {shots.length}
          </span>
          <span className={s.viewSpacer} />
        </div>
        <div className={s.viewStage} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {current && (
            <img
              key={current.photo.src}
              className={s.viewImg}
              src={photoSrc(current.photo, 1440)}
              srcSet={photoSrcSet(current.photo)}
              sizes="100vw"
              alt={current.alt}
            />
          )}
          <button
            type="button"
            className={`${s.viewNav} ${s.viewPrev}`}
            aria-label="Previous photo"
            disabled={shown === 0}
            onClick={() => go(-1)}
          >
            <StayIcon name="back" />
          </button>
          <button
            type="button"
            className={`${s.viewNav} ${s.viewNext}`}
            aria-label="Next photo"
            disabled={shown === shots.length - 1}
            onClick={() => go(1)}
          >
            <StayIcon name="chevron" />
          </button>
        </div>
        <p className={s.viewCaption}>{current?.room}</p>
      </dialog>
    </div>
  );
}
