export default function TextInput({ type = "text", ...props }) {
  return <input type={type} {...props} />;
}
