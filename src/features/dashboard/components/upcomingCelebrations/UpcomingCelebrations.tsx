import dayjs from "dayjs";
import { Award, Cake } from "lucide-react";
import CustomBox from "../../../../components/CustomBox/CustomBox";
import { PersonCell } from "../../../../components/ThemedTable";
import { localToday } from "../../../../components/themedDates";
import { useGetCelebrationsQuery } from "../../dashboardApi";
import type { ICelebration } from "../../types";

/** Rows that fit without scrolling */
const VISIBLE_ROWS = 3;
const SECONDS_PER_ROW = 3;

const whenLabel = (c: ICelebration) =>
  c.daysLeft === 0 ? "Today" : c.daysLeft === 1 ? "Tomorrow" : dayjs(c.date).format("DD MMM");

const CelebrationRow = ({ item }: { item: ICelebration }) => {
  const isBirthday = item.type === "birthday";
  const Icon = isBirthday ? Cake : Award;
  const isToday = item.daysLeft === 0;
  return (
    <li
      className={`h-12 mb-2 px-3 flex items-center gap-3 rounded-xl ${
        isToday ? "bg-primary-20" : "bg-background"
      }`}
    >
      <div className="flex-1 min-w-0">
        <PersonCell
          name={item.name}
          photo={item.photo}
          sub={
            <span className="inline-flex items-center gap-1">
              <Icon size={12} className={isBirthday ? "text-pink-600" : "text-violet-600"} />
              {isBirthday
                ? "Birthday"
                : `${item.years} year${item.years === 1 ? "" : "s"} work anniversary`}
            </span>
          }
        />
      </div>
      <span
        className={`shrink-0 text-xs font-semibold ${item.daysLeft <= 1 ? "text-primary" : "text-black-50"}`}
      >
        {whenLabel(item)}
      </span>
    </li>
  );
};

const UpcomingCelebrations = () => {
  const { data: items = [], isLoading, isError } = useGetCelebrationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const scrolls = items.length > VISIBLE_ROWS;

  return (
    <CustomBox customClasses="w-full h-60 px-5 py-4 flex flex-col">
      <h4 className="text-black font-semibold text-2xl pb-3">
        {dayjs(localToday()).format("MMMM")} Celebrations
      </h4>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: VISIBLE_ROWS }, (_, i) => (
            <div key={i} className="h-12 rounded-xl bg-background animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-gray-500 text-center w-full py-6">
          {isError ? "Celebrations didn't load" : "No more celebrations this month"}
        </p>
      ) : (
        // the list moves up in a loop; the second copy makes the loop seamless
        <div className={`flex-1 min-h-0 ${scrolls ? "celeb-view" : "overflow-hidden"}`}>
          <div
            className={scrolls ? "celeb-track" : ""}
            style={scrolls ? { animationDuration: `${items.length * SECONDS_PER_ROW}s` } : undefined}
          >
            <ul className="flex flex-col">
              {items.map((c) => (
                <CelebrationRow key={c.id} item={c} />
              ))}
            </ul>
            {scrolls && (
              <ul aria-hidden="true" className="celeb-copy flex flex-col">
                {items.map((c) => (
                  <CelebrationRow key={c.id} item={c} />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </CustomBox>
  );
};

export default UpcomingCelebrations;
