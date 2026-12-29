import * as React from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { ImageUpload } from "./image-upload";
import { Person } from "./person";

export default { title: "Components/ImageUpload" } satisfies Meta;

const upload = (file: File) =>
  new Promise<string>((resolve) => setTimeout(() => resolve(URL.createObjectURL(file)), 1200));

function Demo() {
  const [avatar, setAvatar] = React.useState<string | null>(null);
  const [photo, setPhoto] = React.useState<string | null>(null);

  return (
    <div className="max-w-md space-y-6">
      <ImageUpload shape="circle" value={avatar} onChange={setAvatar} upload={upload} />
      <ImageUpload value={photo} onChange={setPhoto} upload={upload} title="Add a package photo" />
      <Person name="Emeka Nwosu" image={avatar} description="Rider · 3 orders out" />
      <Person name="Daniel Amadi" description="0803 123 4567" />
    </div>
  );
}

export const Default: StoryObj = { render: () => <Demo /> };
