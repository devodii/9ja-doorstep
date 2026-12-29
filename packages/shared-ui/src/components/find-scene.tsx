"use client";

import * as React from "react";

import { HouseLineIcon, MapPinIcon, QuestionIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { RiderScene } from "./rider-scene";

export type FindSceneState = "idle" | "searching" | "found";

const HOUSES = [0, 1, 2, 3];
const TARGET = 3;

export function FindScene({
  state = "idle",
  className,
  ...props
}: React.ComponentProps<"div"> & { state?: FindSceneState }) {
  const found = state === "found";
  const searching = state === "searching";

  return (
    <div {...props} data-state={state} className={cn("relative h-40 overflow-hidden lg:h-72", className)}>
      <div className="absolute inset-x-0 bottom-7 grid grid-cols-4 items-end justify-items-center">
        {HOUSES.map((house) => {
          const target = found && house === TARGET;
          const Pin = found ? MapPinIcon : QuestionIcon;

          return (
            <div key={house} className="relative flex flex-col items-center">
              {house === TARGET && !searching && (
                <Pin
                  key={state}
                  weight={found ? "fill" : "bold"}
                  className={cn(
                    "absolute -top-9 size-8 lg:-top-16 lg:size-14",
                    found ? "text-success motion-safe:animate-drop-pin" : "text-warning motion-safe:animate-hover-pin"
                  )}
                />
              )}
              <HouseLineIcon
                weight="duotone"
                className={cn(
                  "size-14 text-muted-foreground/40 transition-all delay-500 duration-500 lg:size-24",
                  searching && "motion-safe:animate-pulse",
                  target && "scale-125 text-success"
                )}
                style={{ animationDelay: `${house * 0.3}s` }}
              />
            </div>
          );
        })}
      </div>
      <div className="absolute inset-x-0 bottom-6 h-px bg-border" />
      <div className="absolute inset-x-6 bottom-3 border-t-2 border-dashed border-success/40" />
      <div
        className={cn(
          "absolute bottom-5 w-20 transition-[left] ease-out motion-reduce:transition-none lg:w-40",
          state === "idle" && "left-[4%] duration-700",
          searching && "left-[55%] motion-safe:animate-cruise",
          found && "left-[66%] duration-700"
        )}
      >
        <RiderScene mark still={!searching} aria-hidden />
      </div>
    </div>
  );
}
