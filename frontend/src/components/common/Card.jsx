export default function Card({ as: Element = "section", className = "", children, ...props }) {
  const classes = className.split(/\s+/).filter(Boolean);
  if (!classes.includes("panel")) classes.unshift("panel");
  return (
    <Element className={classes.join(" ")} {...props}>
      {children}
    </Element>
  );
}
