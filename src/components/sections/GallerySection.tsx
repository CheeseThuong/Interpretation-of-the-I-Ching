import React, { useState, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { GalleryProject } from '../../types';
import { galleryProjects } from '../../data/shared';
import { filterTarotItems } from '@/config/features';
import GalleryModal from '../ui/GalleryModal';
import GalleryFallbackMotif from '../ui/GalleryFallbackMotif';

const badgeClasses =
  'inline-flex items-center rounded-full border border-border-gold/60 bg-card-soft px-2.5 py-1 text-[0.72rem] font-semibold text-gold-soft';

const imageLoaderClasses = (loaded: boolean) =>
  !loaded &&
  "before:absolute before:inset-0 before:z-[1] before:animate-[shimmer_1.3s_linear_infinite] before:[background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.05),rgba(255,255,255,0)),var(--bg-card-soft)] before:[background-size:220%_100%] before:content-['']";

interface ProjectCardProps {
  project: GalleryProject;
  onClick: (project: GalleryProject) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onClick }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const loaded = imgLoaded || hasError;

  return (
    <button
      type="button"
      onClick={() => onClick(project)}
      className="group flex-[0_0_340px] overflow-hidden rounded-[22px] border border-border bg-card text-left shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-border-gold hover:shadow-[var(--shadow-soft)] max-[760px]:flex-[0_0_84vw]"
    >
      <div
        className={cn(
          'relative flex h-[230px] items-center justify-center overflow-hidden bg-card-soft text-gold-muted',
          imageLoaderClasses(loaded),
        )}
      >
        {!hasError ? (
          <img
            src={project.image}
            alt={project.alt}
            width={project.width ?? 1200}
            height={project.height ?? 800}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            onError={() => setHasError(true)}
            className="relative z-[2] h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <GalleryFallbackMotif title={project.title} />
        )}
        <div className="pointer-events-none absolute inset-0 z-[3] flex items-end bg-gradient-to-t from-black/75 via-black/25 to-transparent p-5 opacity-0 transition-opacity duration-200 ease-out group-hover:opacity-100">
          <div>
            <span className="inline-flex items-center rounded-full border border-border-gold/70 bg-black/55 px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary-foreground">
              {project.tag}
            </span>
            <h3 className="mt-1.5 mb-0 font-heading text-xl font-bold text-primary-foreground">
              {project.title}
            </h3>
          </div>
        </div>
      </div>
      <div className="p-5">
        <span className={badgeClasses}>{project.tag}</span>
        <h3 className="mt-2.5 mb-1.5 font-heading text-lg font-bold text-foreground">
          {project.title}
        </h3>
        <p className="m-0 text-sm leading-relaxed text-muted-foreground">{project.description}</p>
      </div>
    </button>
  );
};

const GallerySection: React.FC = () => {
  const [activeProject, setActiveProject] = useState<GalleryProject | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const drag = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    drag.current = { isDown: true, startX: e.pageX - track.offsetLeft, scrollLeft: track.scrollLeft, moved: false };
    track.classList.add('dragging');
  }, []);

  const onMouseLeave = useCallback(() => {
    drag.current.isDown = false;
    trackRef.current?.classList.remove('dragging');
  }, []);

  const onMouseUp = useCallback(() => {
    drag.current.isDown = false;
    trackRef.current?.classList.remove('dragging');
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!drag.current.isDown) return;
    e.preventDefault();
    const track = trackRef.current;
    if (!track) return;
    const x = e.pageX - track.offsetLeft;
    const walk = (x - drag.current.startX) * 1.2;
    if (Math.abs(walk) > 6) drag.current.moved = true;
    track.scrollLeft = drag.current.scrollLeft - walk;
  }, []);

  const scrollTrackBy = useCallback((delta: number) => {
    trackRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  const handleCardClick = useCallback((project: GalleryProject) => {
    if (!drag.current.moved) setActiveProject(project);
  }, []);

  const visibleProjects = filterTarotItems(galleryProjects);

  return (
    <section id="gallery" className="section-anchor bg-[var(--bg-section)] py-16 text-foreground md:py-20">
      <div className="mx-auto w-[min(var(--container),calc(100%-24px))] sm:w-[min(var(--container),calc(100%-32px))]">
        <div className="reveal mx-auto mb-9 max-w-[740px] text-center">
          <p className="mb-2 text-xs font-bold tracking-[0.22em] text-gold-soft uppercase">
            Hành Trình Khám Phá
          </p>
          <h2 className="m-0 font-heading text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.15] font-bold tracking-tight text-foreground">
            Hệ Sinh Thái Nghiên Cứu Đông Phương
          </h2>
          <p className="mx-auto mt-3.5 max-w-[600px] text-sm leading-relaxed text-muted-foreground sm:text-base">
            Kết hợp tính toán thiên văn – lịch pháp chuẩn xác, hệ thống suy luận biểu đồ và đối chiếu cổ thư kinh điển.
          </p>
        </div>

        {/* Accessible Dragging Alternative Controls (WCAG 2.2 AA) */}
        <div className="reveal mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground">
            Kéo ngang hoặc dùng nút mũi tên để khám phá • Nhấn thẻ để xem chi tiết
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollTrackBy(-360)}
              aria-label="Cuộn danh sách tính năng sang trái"
              className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-gold hover:bg-card-soft"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrackBy(360)}
              aria-label="Cuộn danh sách tính năng sang phải"
              className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-gold hover:bg-card-soft"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="reveal flex cursor-grab select-none gap-5 overflow-x-auto px-1 pt-1 pb-5 [scrollbar-width:none] [&.dragging]:cursor-grabbing [&::-webkit-scrollbar]:hidden"
          aria-label="Danh sách các mô-đun nghiên cứu"
          ref={trackRef}
          onMouseDown={onMouseDown}
          onMouseLeave={onMouseLeave}
          onMouseUp={onMouseUp}
          onMouseMove={onMouseMove}
        >
          {visibleProjects.map((project) => (
            <ProjectCard key={project.title} project={project} onClick={handleCardClick} />
          ))}
        </div>
      </div>

      <GalleryModal project={activeProject} onClose={() => setActiveProject(null)} />
    </section>
  );
};

export default GallerySection;
