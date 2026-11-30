import Swal from "sweetalert2";
import type { ITaskList } from "../taskApi";

const swalClasses = {
  container: "swal-top-container",
  popup: "swal-rounded-popup",
  confirmButton: "swal-rounded-button",
  cancelButton: "swal-rounded-button swal-cancel-button",
};

/** Asks before deleting a list. Resolves to the list its tasks will move to, or null if cancelled. */
export const confirmDeleteList = async (
  list: ITaskList,
  lists: ITaskList[],
  taskCount: number,
): Promise<ITaskList | null> => {
  const others = lists.filter((l) => l.id !== list.id);
  if (!others.length) {
    await Swal.fire({
      title: "Can't delete the only list",
      text: "A project needs at least one to-do list. Rename it instead.",
      icon: "info",
      customClass: swalClasses,
    });
    return null;
  }
  const target = others[0];
  const res = await Swal.fire({
    title: `Delete "${list.title}"?`,
    text: taskCount
      ? `Its ${taskCount} task${taskCount === 1 ? "" : "s"} will move to "${target.title}". No tasks are deleted.`
      : "This list is empty.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Delete list",
    cancelButtonText: "Cancel",
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#E0E0E0",
    reverseButtons: true,
    focusCancel: true,
    customClass: swalClasses,
  });
  return res.isConfirmed ? target : null;
};

