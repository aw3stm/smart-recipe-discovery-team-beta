import type { ReactNode } from "react";

interface FormContainerProps {
  children: ReactNode;
}

function FormContainer({ children }: FormContainerProps) {
  return (
    <div className="bg-forground w-full max-w-101.5 rounded-lg p-5">
      {children}
    </div>
  );
}

export default FormContainer;
