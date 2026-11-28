export default function Button({ type = "button", className = "", children, ...props }) {
  const classes = className.split(/\s+/).filter(Boolean);
  if (!classes.includes("button")) classes.unshift("button");
  return (
    <button type={type} className={classes.join(" ")} {...props}>
      {children}
    </button>
  );
}
