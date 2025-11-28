"use client";

import { motion } from "framer-motion";
import { Button } from "./ui/button";
import { useRouter } from "next/navigation";
import { ForwardIcon } from "lucide-react";

export default function Hero() {
  const router = useRouter();

  const questionStyle = {
    background: "var(--color-primary)",
    color: "var(--color-primary-foreground)",
  } as React.CSSProperties;

  const cardStyle = {
    background: "var(--color-sidebar)",
    color: "var(--color-sidebar-foreground)",
    boxShadow: "var(--shadow)",
  } as React.CSSProperties;

  const highlightStyle = {
    background: "var(--color-primary)",
    color: "var(--color-primary-foreground)",
  } as React.CSSProperties;

  return (
    <section id="home" className="py-12">
      <div className="container mx-auto px-6 md:px-12">
        <div className="flex flex-col-reverse md:flex-row items-center gap-10">
          {/* Left: Text / Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="w-full md:w-1/2 flex flex-col items-center"
          >
            {/* small question badge */}
            <div
              style={questionStyle}
              className="inline-block rounded-md px-4 py-2 font-semibold text-sm md:text-base"
            >
              At the end of every month, do you ask yourself
            </div>

            {/* scalable card with responsive text */}
            <div
              style={cardStyle}
              className="mt-6 rounded-xl p-6 md:p-8 max-w-[380px] w-full"
            >
              {/* Use a block of stacked text that scales with clamp */}
              <div
                className="font-extrabold leading-tight text-[clamp(2.4rem,6vw,5rem)] md:text-[clamp(3rem,7vw,6rem)]"
                style={{ lineHeight: 0.95 }}
              >
                <div className="whitespace-pre-wrap">Where</div>
                <div className="whitespace-pre-wrap">did</div>
                <div className="whitespace-pre-wrap">my</div>

                {/* money highlight - inline block sized to text */}
                <div
                  className="inline-block mt-3 px-3 py-1 rounded-md text-[clamp(1.6rem,5.5vw,3.2rem)] md:text-[clamp(2.2rem,6vw,3.6rem)] font-extrabold"
                  style={{ background: "green", color: "var(--color-primary-foreground)" }}
                >
                  money
                </div>

                <div className="block mt-2">go?</div>
              </div>
            </div>

            {/* tagline */}
            <div
              className="mt-6 rounded-md px-4 py-2 font-semibold text-sm md:text-base"
              style={{ background: "var(--color-accent)", color: "var(--color-accent-foreground)" }}
            >
              Then CoinVergence is for you!
            </div>

            <div className="mt-4">
              <Button
                onClick={() => router.push("/dashboard")}
                className="mt-2 inline-flex items-center gap-2"
                style={{ background: "var(--color-primary)", color: "var(--color-primary-foreground)" }}
              >
                Go to Dashboard <ForwardIcon />
              </Button>
            </div>
          </motion.div>

          {/* Right: big illustration */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="w-full md:w-1/2 flex justify-center md:justify-end"
          >
            <img
              src="/hero.png"
              alt="credit cards illustration"
              className="w-full max-w-[520px] object-contain"
              draggable={false}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
