import type { ReactNode } from "react";

interface FormContainerProps {
  children: ReactNode;
}

function FormContainer({ children }: FormContainerProps) {
  return (
    <div className="w-full max-w-101.5 rounded-lg bg-foreground p-5 shadow-md">
      {children}
    </div>
  );
}

export default FormContainer;
