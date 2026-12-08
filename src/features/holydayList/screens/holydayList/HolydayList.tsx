/* eslint-disable react-hooks/exhaustive-deps */
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
import { Skeleton } from "@mui/material";
import { useGetHolidaysQuery } from "../../holydayListApi";
import { userInState } from "../../../auth/authSlice";
import CustomBox from "../../../../components/CustomBox/CustomBox";
import CustomButton from "../../../../components/CustomButton/CustomButton";
import EmptyScreenView from "../../../../shared/components/EmptyScreenView/EmptyScreenView";
import { Icons } from "../../../../assets/myAssets/exporter";
import { TbPlus } from "react-icons/tb";
import HolidayForm from "../../components/HolidayForm/HolidayForm.js";
import { HOLIDAY_CATEGORIES, type IHolidayFlat } from "../../holydayList.types";

const HolidayList = () => {
  const user = useSelector(userInState);
  const { data, isLoading } = useGetHolidaysQuery();

  const canEdit =
    user?.user_type === "Admin" ||
    user?.user_type === "Hr" ||
    user?.user_type === "Management";

  // holidays split by category, each sorted by date
  const groups = useMemo(() => {
    const sorted = [...(data || [])].sort(
      (a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf(),
    );
    return HOLIDAY_CATEGORIES.map((c) => ({
      ...c,
      items: sorted.filter((h) => h.category === c.value),
    }));
  }, [data]);

  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [selectedHoliday, setSelectedHoliday] = useState<number | null>(null);

  const handleAddHoliday = () => {
    setSelectedHoliday(null);
    setOpenAddDialog(true);
  };

  const handleEditHoliday = (id: number) => {
    setSelectedHoliday(id);
    setOpenAddDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenAddDialog(false);
    setSelectedHoliday(null);
  };

  const today = dayjs().startOf("day");

  const renderRow = (h: IHolidayFlat) => {
    const past = dayjs(h.date).isBefore(today);
    return (
      <li
        key={h.id}
        className={`flex items-center gap-4 py-3 px-4 border-b last:border-b-0 border-slate-100 ${
          past ? "opacity-50" : ""
        }`}
      >
        <div className="w-14 shrink-0 text-center rounded-lg bg-slate-50 py-1">
          <div className="text-lg font-semibold leading-6">{dayjs(h.date).format("DD")}</div>
          <div className="text-xs uppercase text-slate-500">{dayjs(h.date).format("MMM")}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">
            {h.name}
            {h.isHalfDay && (
              <span className="ml-2 align-middle text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                Half Day
              </span>
            )}
          </div>
          <div className="text-sm text-slate-500">
            {dayjs(h.date).format("dddd, DD/MM/YYYY")}
          </div>
        </div>
        {canEdit && (
          <button onClick={() => handleEditHoliday(h.id)} title="Edit holiday">
            <img src={Icons.EDIT} alt="edit" />
          </button>
        )}
      </li>
    );
  };

  const isEmpty = !isLoading && (data || []).length === 0;

  return (
    <CustomBox customClasses="p-5 h-full space-y-6 flex flex-col overflow-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Holiday List</h2>

        {canEdit && (
          <CustomButton
            label="Add Holiday"
            icon={<TbPlus size={22} />}
            onClick={handleAddHoliday}
          />
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={60} />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="h-full flex justify-center items-center">
          <EmptyScreenView
            emptyViewTitle="No holiday found"
            emptyViewSubTitle="There are not any holiday"
            isDataEmpty
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {groups.map((g) => (
            <section key={g.value} className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h3 className="text-lg font-semibold">{g.label}</h3>
                <span className="text-sm text-slate-500">{g.items.length}</span>
              </div>
              {g.items.length ? (
                <ul>{g.items.map(renderRow)}</ul>
              ) : (
                <p className="px-4 py-6 text-sm text-slate-500">No holidays in this category yet.</p>
              )}
            </section>
          ))}
        </div>
      )}

      <HolidayForm
        open={openAddDialog}
        holidayId={selectedHoliday}
        onClose={handleCloseDialog}
      />
    </CustomBox>
  );
};

export default HolidayList;
