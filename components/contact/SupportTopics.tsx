import type { ComponentType } from "react";
import HandshakeIcon from "@/components/icons/HandshakeIcon";
import HeadsetIcon from "@/components/icons/HeadsetIcon";
import LightbulbIcon from "@/components/icons/LightbulbIcon";

interface SupportTopic {
  id: string;
  Icon: ComponentType<{ className?: string }>;
  title: string;
  text: string;
}

// Copy matches the Figma frame word for word, including its repeated
// "Feedback & suggestions" card; swap it when the design is updated.
const topics: SupportTopic[] = [
  {
    id: "support",
    Icon: HeadsetIcon,
    title: "General support",
    text: "Have questions about our platform or need help finding your way around? We're happy to help.",
  },
  {
    id: "feedback",
    Icon: LightbulbIcon,
    title: "Feedback & suggestions",
    text: "Have an idea for a new feature or a suggestion for improvement? Your feedback helps us grow.",
  },
  {
    id: "collaboration",
    Icon: HandshakeIcon,
    title: "Feedback & suggestions",
    text: "Have an idea for a new feature or a suggestion for improvement? Your feedback helps us grow.",
  },
];

function SupportTopics() {
  return (
    <ul className="flex flex-col gap-lg pl-md md:max-w-84">
      {topics.map(({ id, Icon, title, text }) => (
        <li key={id}>
          <Icon />
          <h2 className="mt-xs text-small font-semibold md:text-body">
            {title}
          </h2>
          <p className="text-small md:text-body">{text}</p>
        </li>
      ))}
    </ul>
  );
}

export default SupportTopics;
