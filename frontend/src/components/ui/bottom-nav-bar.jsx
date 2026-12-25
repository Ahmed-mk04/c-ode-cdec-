import { useState } from "react";

import { motion } from "framer-motion";
import {
  Home,
  LineChart,
  CreditCard,
  MessageCircle,
  Trophy,
  User,
} from "lucide-react";

import { cn } from "../../lib/utils";
import "./bottom-nav-bar.css";

/**
 * Bottom Nav Bar by Arunachalam (21st.dev), ported from TypeScript to JavaScript
 * for the existing React + JavaScript + Vite frontend. Markup, accessibility
 * attributes, Framer Motion springs and Tailwind/shadcn styling are preserved.
 */

const navItems = [
  { label: "Home", icon: Home },
  { label: "Portfolio", icon: LineChart },
  { label: "Transactions", icon: CreditCard },
  { label: "Messages", icon: MessageCircle },
  { label: "Rewards", icon: Trophy },
  { label: "Profile", icon: User },
];

const MOBILE_LABEL_WIDTH = 72;
// "Leaderboard" does not fit in the usual width.
const labelWidth = (label) => (label.length > 9 ? 108 : MOBILE_LABEL_WIDTH);

export function BottomNavBar({
  className,
  items = navItems,
  activeIndex,
  onNavigate,
  defaultIndex = 0,
  stickyBottom = false,
}) {
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);
  const Item = onNavigate ? motion.a : motion.button;

  return (
    <motion.nav
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      role="navigation"
      aria-label="Bottom Navigation"
      className={cn(
        "bottom-nav-bar",
        stickyBottom && "bottom-nav-bar--sticky",
        className,
      )}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isActive = (activeIndex ?? selectedIndex) === idx;

        return (
          <Item
            key={item.label}
            whileTap={{ scale: 0.97 }}
            className={cn(
              "bottom-nav-bar__item",
              isActive
                ? "bottom-nav-bar__item--active"
                : "bottom-nav-bar__item--inactive",
            )}
            onClick={onNavigate ? (event) => onNavigate(event, item.path) : () => setSelectedIndex(idx)}
            href={onNavigate ? item.path : undefined}
            aria-label={item.label}
            aria-current={isActive ? "page" : undefined}
            type={onNavigate ? undefined : "button"}
          >
            <Icon
              size={22}
              strokeWidth={2}
              aria-hidden
              className="bottom-nav-bar__icon"
            />

            <motion.div
              initial={false}
              animate={{
                width: isActive ? `${labelWidth(item.label)}px` : "0px",
                opacity: isActive ? 1 : 0,
                marginLeft: isActive ? "8px" : "0px",
              }}
              transition={{
                width: { type: "spring", stiffness: 350, damping: 32 },
                opacity: { duration: 0.19 },
                marginLeft: { duration: 0.19 },
              }}
              className="bottom-nav-bar__label-wrap"
            >
              <span
                className={cn(
                  "bottom-nav-bar__label",
                  isActive
                    ? "bottom-nav-bar__label--active"
                    : "bottom-nav-bar__label--inactive",
                )}
                title={item.label}
              >
                {item.label}
              </span>
            </motion.div>
          </Item>
        );
      })}
    </motion.nav>
  );
}

export default BottomNavBar;
