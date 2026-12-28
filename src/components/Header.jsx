import styles from "./Header.module.css";

const NAV_ITEMS = [
  { id: "home",      label: "Home",      icon: "⌂" },
  { id: "workout",   label: "Workout",   icon: "🏋" },
  { id: "progress",  label: "Progress",  icon: "📈" },
  { id: "blueprint", label: "Blueprint", icon: "◈" },
];

export default function Header({
  activeNav,
  onNavigate,
  hasProfile,
  isDemo,
  isSignedIn,
  onSignIn,
  onSignOut,
  onExitDemo,
}) {
  return (
    <>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.logo}
          onClick={() => onNavigate && onNavigate("home")}
          aria-label="Apex Lifts Home"
        >
          <span className={styles.apex}>APEX</span>
          <span className={styles.dot}>·</span>
          <span className={styles.lifts}>LIFTS</span>
        </button>

        {hasProfile && (
          <nav className={styles.desktopNav} aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.navLink} ${activeNav === item.id ? styles.navActive : ""}`}
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        <div className={styles.actions}>
          {isDemo && (
            <button type="button" className={styles.demoBadge} onClick={onExitDemo} title="Exit demo mode">
              <span className={styles.demoDot} />
              Demo · Exit
            </button>
          )}

          {isSignedIn ? (
            <button type="button" className={styles.authBtn} onClick={onSignOut}>
              Sign out
            </button>
          ) : (
            onSignIn && (
              <button type="button" className={styles.authBtn} onClick={onSignIn}>
                Sign in
              </button>
            )
          )}
        </div>
      </header>

      {hasProfile && (
        <nav className={styles.mobileNav} aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.mobileTab} ${activeNav === item.id ? styles.mobileTabActive : ""}`}
              onClick={() => onNavigate(item.id)}
            >
              <span className={styles.mobileIcon} aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
