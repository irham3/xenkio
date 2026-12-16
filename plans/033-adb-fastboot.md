# 033 ADB and Fastboot in the browser (issue #461)

## Plan

One page, two modes, over WebUSB. ADB: device information, shell, APK install, copy files both ways,
screenshot, restart. Fastboot: variables, flash one partition from a file the user picks, restart.

Libraries: Tango (`@yume-chan/adb`, MIT) and fastboot.js (`android-fastboot`, MIT).

## Safety

- Flashing needs the typed phrase `flash <partition>` under a warning. There is no erase or wipe.
- No unlock command, no way to send other Fastboot commands, and partition names are limited to
  letters, digits, `-` and `_`.
- No firmware is downloaded.
- `Permissions-Policy` allows `usb=(self)` on every page: a per-page header would not apply after
  in-app navigation. The browser still needs a click and its own device chooser.

## Not done

- WebSerial, which the issue also names, is for serial boards and Qualcomm or MediaTek modes; neither
  ADB nor Fastboot uses it.
- No device was available. Only the parsing is unit-tested and the page was checked without a device,
  so nothing is tested on hardware. The Fastboot flash flow was run against a simulated USB bootloader;
  connecting over ADB, the shell and file transfer were not run at all. No comparison with
  another web ADB tool was run.
