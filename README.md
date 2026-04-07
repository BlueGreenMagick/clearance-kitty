# ClearanceKit Typescript

ClearanceKit Typescript (clearancekitty) is a config generator for [ClearanceKit](https://github.com/craigjbass/clearancekit), a file access authorization system for MacOS. Write your clearancekit configuration in Typescript and generate a `.mobileconfig` MDM configuration ready to use.


Features:
- Automatically generate `.mobileconfig` plist file from typescript
- Typescript type hints

## Installing ClearanceKit

Install latest ClearanceKit from its [github release](https://github.com/craigjbass/clearancekit/releases)

After installing:

1. Go to **Settings > Login Items & Extensions > Endpoint Security Extensions** and allow ClearanceKit.app.
2. Go to **Settings > Privacy & Security > Full Disk Access** and allow 'opfilter'.

## clearance-kitty Usage

```bash
mkdir my-clearance-kit-config && cd my-clearance-kit-config
pnpm init
pnpm add clearance-kitty
```

Create a `clearance.config.ts`:

```ts
import { defineConfig } from "clearance-kitty";

export default defineConfig({
  
});
```

Generate the config:

```bash
pnpm clearance-kitty
```

This writes `clearance-kit.mobileconfig` to the current directory. To apply it:

1. Double-click `clearance-kit.mobileconfig`.
2. Go to **Settings > Privacy Downloaded > Device Management** and install the profile.

```bash
pnpm clearance-kitty --config path/to/other.config.ts   # use a custom config file
```


### Other Data Types

For plist `<data>` values, use `PlistData`:

```ts
import { PlistData } from "clearance-kitty";

const certs = PlistData.fromBytes(
  new TextEncoder().encode("-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n"),
);

const sameCerts = PlistData.fromBase64("LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCg==");
```

There is also `PlistReal` for non-integers that writes `<real>` in plist.


## Development

**Requirements:** [mise](https://mise.jdx.dev)

```bash
mise i         # Install required tools
pnpm install   # install dependencies
pnpm build     # build to dist/
pnpm lint      # lint with biome
pnpm lint:fix  # fix lints and formatting
pnpm check     # Run type check
```


## Credits
This project incorporates code and documentation from Santa (https://github.com/northpolesec/santa),
used under the Apache License, Version 2.0.
