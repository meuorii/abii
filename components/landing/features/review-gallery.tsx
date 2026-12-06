import Image from "next/image";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/motion/scroll-reveal";
import { featureHeading, screenshotClass, sectionSpacing, supportingCopy } from "./feature-styles";
import { ScreenshotViewer } from "./screenshot-viewer";

const modes = [
  {
    name: "Multiple Choice", src: "multiple-choice.png", alt: "Multiple Choice review showing a question and four selectable answers",
    description: "Choose the correct answer from a set of options. Practice recognizing key concepts while distinguishing them from similar or incorrect alternatives.",
  },
  {
    name: "Identification", src: "identification.png", alt: "Identification review showing a question and a text field for recalling the answer",
    description: "Recall the answer independently and type it yourself. Challenge your memory without relying on a list of possible answers.",
  },
  {
    name: "True or False", src: "true-or-false.png", alt: "True or False review showing a statement and both answer choices",
    description: "Decide whether a statement is accurate. Practice understanding the meaning behind a concept rather than simply memorizing its wording.",
  },
];

export function ReviewGallery() {
  return (
    <>
      <StaggerContainer as="ul" stagger={0.12} className={`grid items-start gap-y-8 md:gap-x-5 xl:gap-x-6 md:@min-[44rem]/features:@max-[66rem]/features:grid-cols-4 md:@min-[66rem]/features:grid-cols-3 ${sectionSpacing}`}>
        {modes.map(({ name, src, alt, description }, index) => {
          const image = `/landing/features/${src}`;
          return (
            <StaggerItem
              as="li" key={src} index={index} revealOnFocus
              className="md:@min-[44rem]/features:@max-[66rem]/features:col-span-2 md:@min-[44rem]/features:@max-[66rem]/features:last:col-start-2"
            >
              <figure>
                <Image className={screenshotClass} src={image} alt={alt} width={1920} height={1080} unoptimized />
                <figcaption className="mt-4 xl:mt-5">
                  <h3 className={featureHeading}>{name}</h3>
                  <p className={`mt-2 md:mt-2.5 xl:mt-3 ${supportingCopy}`}>{description}</p>
                  <div className="mt-3 xl:mt-4">
                    <ScreenshotViewer src={image} alt={alt} width={1920} height={1080} title={name} />
                  </div>
                </figcaption>
              </figure>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
      <div className="mt-5 border-t border-border pt-4 md:mt-6 xl:mt-8">
        <ScrollReveal>
          <p className={supportingCopy}><strong className="font-semibold text-foreground">Mixed / Random.</strong> Combine different question types in a single review session for more varied practice.</p>
        </ScrollReveal>
      </div>
    </>
  );
}
