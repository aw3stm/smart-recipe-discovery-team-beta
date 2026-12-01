import type { ReactNode } from "react";

interface FormContainerProps {
  children: ReactNode;
}

function FormContainer({ children }: FormContainerProps) {
  return (
    <div className="w-full max-w-101.5 rounded-lg bg-[#D9D9D9] p-5">
      {children}
    </div>
  );
}

export default FormContainer;
