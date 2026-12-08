type ButtonVariant = "primary" | "secondary" | "danger" | "success";

export function useButtonStyles(variant: ButtonVariant = "primary") {
  const baseStyle =
    "inline-flex items-center justify-center rounded px-4 py-2.5 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";

  const variantStyle: Record<ButtonVariant, string> = {
    primary: "bg-primary text-on-primary shadow-sm hover:bg-primary-container",
    secondary:
      "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low",
    danger: "bg-tertiary text-on-primary hover:opacity-90",
    success: "bg-secondary text-on-secondary hover:opacity-90",
  };

  return `${baseStyle} ${variantStyle[variant]}`;
}

export function useAuthFormSubmitStyles() {
  return `${useButtonStyles("primary")} w-full`;
}
