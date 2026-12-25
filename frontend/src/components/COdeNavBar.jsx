import { adminRoutes, routes } from "../routes";
import { LogOut, Settings } from "lucide-react";
import { isMockRulesAdmin } from "../features/protocol/rulesRole";
import BottomNavBar from "./ui/bottom-nav-bar";
import "./COdeNavBar.css";
import { AVAILABLE, LIVE } from "../live/mode.js";
import { session } from "../live/session.js";

export default function COdeNavBar({ path, onNavigate, stickyBottom = false }) {
  const params = new URLSearchParams();
  const admin = Boolean(onNavigate) && isMockRulesAdmin(window.location.search, import.meta.env.DEV);
  const visibleRoutes = admin ? [...adminRoutes, { path: "/settings", label: "Settings", icon: Settings }] : routes;
  if (AVAILABLE && onNavigate) {
    const query = new URLSearchParams(window.location.search);
    if (query.has("team")) params.set("team", query.get("team"));
    if (admin) params.set("role", "admin");
  }
  const items = !params.size ? visibleRoutes : visibleRoutes.map((item) => ({
    ...item, path: `${item.path}?${params}`,
  }));
  const leaving = LIVE && onNavigate && session().role ? [{ path: "/logout", label: "Log out", icon: LogOut }] : [];
  // The link itself opens /logout: only a refused confirmation stops it.
  const follow = onNavigate && ((event, target) => {
    if (target !== "/logout") onNavigate(event, target);
    else if (!window.confirm("Log out of C-ODE?")) event.preventDefault();
  });
  return (
    <BottomNavBar
      className="code-nav"
      items={[...items, ...leaving]}
      activeIndex={path == null ? undefined : visibleRoutes.findIndex(item => item.path === path)}
      onNavigate={follow}
      stickyBottom={stickyBottom}
    />
  );
}
