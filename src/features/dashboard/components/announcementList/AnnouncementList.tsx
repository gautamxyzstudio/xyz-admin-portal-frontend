import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import CustomBox from "../../../../components/CustomBox/CustomBox";
import AnnouncementCard from "../../../announcements/components/AnnouncementCard/AnnouncementCard";
import { useGetAnnouncementsQuery } from "../../../announcements/announcementsApi";
import { celebrationKind, istToday } from "../../../announcements/celebrations";

const AnnouncementList = ({ customHeight }: { customHeight: string }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const {
    data: allAnnouncements = [],
    isLoading,
    isFetching,
  } = useGetAnnouncementsQuery();

  // birthday wishes show only on the birthday itself (IST), not on the days after
  const announcementsList = useMemo(() => {
    const today = istToday();
    return allAnnouncements.filter(
      (a) => celebrationKind(a.title) !== "birthday" || String(a.date || "").slice(0, 10) === today,
    );
  }, [allAnnouncements]);

  // GSAP Auto Scroll
  useEffect(() => {
    if (!containerRef.current || !contentRef.current) return;

    if (announcementsList.length <= 3) {
      tweenRef.current?.kill();
      tweenRef.current = null;

      containerRef.current
        .querySelectorAll(".clone")
        .forEach((n) => n.remove());

      return;
    }

    const container = containerRef.current;
    const content = contentRef.current;

    if (container.querySelector(".clone")) return;

    const clone = content.cloneNode(true) as HTMLDivElement;
    clone.classList.add("clone");
    container.appendChild(clone);

    const contentHeight = content.scrollHeight;
    if (!contentHeight) return;

    tweenRef.current?.kill();

    tweenRef.current = gsap.to(container, {
      scrollTop: contentHeight,
      duration: announcementsList.length * 3,
      ease: "none",
      repeat: -1,
      modifiers: {
        scrollTop: (value) => `${parseFloat(value) % contentHeight}`,
      },
    });

    const pause = () => tweenRef.current?.pause();
    const play = () => tweenRef.current?.play();

    container.addEventListener("mouseenter", pause);
    container.addEventListener("mouseleave", play);
    container.addEventListener("wheel", pause);

    return () => {
      tweenRef.current?.kill();
      container.querySelectorAll(".clone").forEach((n) => n.remove());
      container.removeEventListener("mouseenter", pause);
      container.removeEventListener("mouseleave", play);
      container.removeEventListener("wheel", pause);
    };
  }, [announcementsList.length]);

  return (
    <CustomBox
      compRef={containerRef}
      customClasses={`p-5 pt-0 w-[41%] ${customHeight} ${
        announcementsList.length > 3 ? "overflow-y-scroll" : "overflow-y-auto"
      } scrollbar-hide`}
    >
      <h4 className="text-black font-semibold text-2xl sticky top-0 bg-white z-10 w-full pt-4 pb-2">
        Announcements
      </h4>

      <div ref={contentRef} className="flex flex-col gap-y-3 mt-4">
        {isLoading || isFetching ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-background animate-pulse w-full h-30 rounded-2xl"
            />
          ))
        ) : announcementsList.length > 0 ? (
          announcementsList.map((announce) => (
            <AnnouncementCard
              key={announce.id}
              id={announce.id}
              title={announce.title}
              description={announce.description}
              date={announce.date}
            />
          ))
        ) : (
          <p className="text-gray-500 text-center w-full py-6">
            No announcements available
          </p>
        )}
      </div>
    </CustomBox>
  );
};

export default AnnouncementList;
