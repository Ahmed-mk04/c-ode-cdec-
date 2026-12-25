import { adminRoutes, routes } from "../routes";
import { Settings } from "lucide-react";
import { isMockRulesAdmin } from "../features/protocol/rulesRole";
import BottomNavBar from "./ui/bottom-nav-bar";
import "./COdeNavBar.css";
import { AVAILABLE } from "../live/mode.js";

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
  return (
    <BottomNavBar
      className="code-nav"
      items={items}
      activeIndex={path == null ? undefined : visibleRoutes.findIndex(item => item.path === path)}
      onNavigate={onNavigate}
      stickyBottom={stickyBottom}
    />
  );
}
