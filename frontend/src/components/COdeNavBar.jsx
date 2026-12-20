import { routes } from "../routes";
import BottomNavBar from "./ui/bottom-nav-bar";
import "./COdeNavBar.css";

export default function COdeNavBar({ path, onNavigate, stickyBottom = false }) {
  return (
    <BottomNavBar
      className="code-nav"
      items={routes}
      activeIndex={path == null ? undefined : routes.findIndex(item => item.path === path)}
      onNavigate={onNavigate}
      stickyBottom={stickyBottom}
    />
  );
}
