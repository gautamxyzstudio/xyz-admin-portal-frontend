import CustomBox from "../../components/CustomBox/CustomBox";
import CustomButton from "../../components/CustomButton/CustomButton";
import { Logout } from "@mui/icons-material";
import { Images } from "../../assets/myAssets/exporter";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import { getRoutes } from "../../routes";
import { userDetailsInState, userInState } from "../../features/auth/authSlice";
import { useGetLeaveRequestsQuery } from "../../features/leaves/leavesApi";
import { useGetFormSubmissionsUnreadCountQuery } from "../../features/formSubmissions/formSubmissionsApi";
import { useState } from "react";
import { ExpandLess, ExpandMore } from "@mui/icons-material";
import {
  parseBlogRegion,
  resolveBlogRegion,
  setStoredBlogRegion,
} from "../../features/blogs/blogRegion";
 
const SideNav = () => {
  const dispatcher = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(userInState);
  const userDetail = useSelector(userDetailsInState);
  // Which parent menus (e.g. Blog List) are expanded
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const handleLinkPress = (href: string) => {
    if (href === "Log Out") {
      dispatcher({ type: "RESET" });
      navigate("/login");
    }
  };
    const { data } = useGetLeaveRequestsQuery(undefined, {
      refetchOnFocus:true
    });
   
    // new website enquiries badge — Management only
    const isManagement = user?.user_type === "Management";
    const { data: formUnread = 0 } = useGetFormSubmissionsUnreadCountQuery(undefined, {
      skip: !isManagement,
      pollingInterval: 60_000,
      refetchOnFocus: true,
    });

      const routes = getRoutes(userDetail, data?.data?.length, isManagement ? formUnread : 0, isManagement);


  if (!user) return null;

  const filteredRoutes = routes.filter((route) =>
    route.permissions.includes(user?.user_type),
  );

  return (
    <CustomBox customClasses="pl-5 pr-2 py-6 flex w-[18%] h-full flex-col justify-between items-center overflow-clip overflow-y-scroll scrollbar-hide">
      <div className="w-full h-full  flex flex-col gap-y-8">
        <Link to="/">
          <img
            className="w-[80%] h-full"
            src={Images.BRAND_LOGO}
            alt="XYZ Studio"
          />
        </Link>
        <div className="flex flex-col gap-y-1 h-full overflow-scroll scrollbar-hide">
          {filteredRoutes.map((route) => {
            const isActive =
              location.pathname === route.route ||
              location.pathname.startsWith(route.route + "/");
            const children =
              "children" in route && route.children ? route.children : null;

            if (children) {
              const isOpen = openMenus[route.key] ?? isActive;
              const currentRegion = resolveBlogRegion(location.state);
              return (
                <div key={route.key} className="flex flex-col">
                  <button
                    type="button"
                    title={route.name}
                    onClick={() =>
                      setOpenMenus((prev) => ({ ...prev, [route.key]: !isOpen }))
                    }
                    className={`flex flex-row gap-x-1 items-center cursor-pointer text-left ${
                      isActive ? "py-2" : "py-3.5"
                    }`}
                  >
                    <div
                      className={`${
                        isActive ? "flex" : "hidden"
                      } w-0.75 h-9 mr-2 rounded-r-xs bg-[linear-gradient(95deg,#ff7300_0%,#d17200_100%)] transition duration-300 ease-in-out`}
                    />
                    <img
                      src={isActive ? route.iconFill : route.icon}
                      alt={route.key}
                      className={`w-6 h-6 object-contain transition duration-300 ease-in-out ${
                        isActive ? "" : "ml-4"
                      }`}
                    />
                    <span
                      className={`${
                        isActive
                          ? "bg-[linear-gradient(135deg,#ff7300_0%,#d17200_100%)] text-transparent bg-clip-text"
                          : "text-black-50"
                      } transition text-sm duration-300 ease-in-out flex-1`}
                    >
                      {route.name}
                    </span>
                    {isOpen ? (
                      <ExpandLess fontSize="small" className="text-black-50 mr-2" />
                    ) : (
                      <ExpandMore fontSize="small" className="text-black-50 mr-2" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="flex flex-col gap-y-1 pl-12 pb-1">
                      {children.map((child) => {
                        // Route-based child (e.g. Time Log → Timelines / Screenshots)
                        if ("route" in child && child.route) {
                          const childRoute = child.route as string;
                          const isChildActive = location.pathname === childRoute;
                          return (
                            <button
                              key={child.key}
                              type="button"
                              onClick={() => navigate(childRoute)}
                              className={`text-left text-sm py-2 cursor-pointer transition duration-300 ease-in-out ${
                                isChildActive
                                  ? "text-primary font-semibold"
                                  : "text-black-50 hover:text-primary"
                              }`}
                            >
                              {child.name}
                            </button>
                          );
                        }
                        // Blog region child
                        const childRegion = parseBlogRegion("region" in child ? child.region : undefined);
                        const isChildActive =
                          isActive && currentRegion === childRegion;
                        return (
                          <button
                            key={child.key}
                            type="button"
                            onClick={() => {
                              setStoredBlogRegion(childRegion);
                              navigate(route.route, {
                                state: { region: childRegion },
                              });
                            }}
                            className={`text-left text-sm py-2 cursor-pointer transition duration-300 ease-in-out ${
                              isChildActive
                                ? "text-primary font-semibold"
                                : "text-black-50 hover:text-primary"
                            }`}
                          >
                            {child.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={route.key}
                to={route.route}
                title={route.name}
                className={`flex flex-row gap-x-1 items-center ${
                  isActive ? "py-2" : "py-3.5"
                }`}
              >
                <div
                  className={`${
                    isActive ? "flex" : "hidden"
                  } w-0.75 h-9 mr-2 rounded-r-xs bg-[linear-gradient(95deg,#ff7300_0%,#d17200_100%)] transition duration-300 ease-in-out`}
                />
                <img
                  src={isActive ? route.iconFill : route.icon}
                  alt={route.key}
                  className={`w-6 h-6 object-contain transition duration-300 ease-in-out ${
                    isActive ? "" : "ml-4"
                  }`}
                />
                <span
                  className={`${
                    isActive
                      ? "bg-[linear-gradient(135deg,#ff7300_0%,#d17200_100%)] text-transparent bg-clip-text"
                      : "text-black-50"
                  } transition text-sm duration-300 ease-in-out`}
                >
                  {route.name}
                 {route.count && <span className="py-1 px-2 ml-2 rounded-full text-xs text-primary font-bold bg-primary-20">{route.count}</span>}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <CustomButton
        label="Log Out"
        icon={<Logout />}
        buttonStyle="secondary"
        customStyles="py-3.5! mt-7 w-[90%]"
        onClick={() => handleLinkPress("Log Out")}
      />
    </CustomBox>
  );
};

export default SideNav;
