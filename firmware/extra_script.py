Import("env")
import os


def merge_firmware(source, target, env):
    out_dir = os.path.join(env.subst("$PROJECT_DIR"), "dist")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, "destille-flash.bin")
    esptool = os.path.join(env.PioPlatform().get_package_dir("tool-esptool"), "esptool")
    boot_app0 = os.path.join(
        env.PioPlatform().get_package_dir("framework-arduinoespressif32"),
        "tools",
        "partitions",
        "boot_app0.bin",
    )
    cmd = " ".join(
        [
            '"' + esptool + '"',
            "--chip",
            "esp32s3",
            "merge-bin",
            "-o",
            '"' + out + '"',
            "--flash-mode",
            "dio",
            "--flash-freq",
            "80m",
            "--flash-size",
            "8MB",
            "0x0",
            '"$BUILD_DIR/bootloader.bin"',
            "0x8000",
            '"$BUILD_DIR/partitions.bin"',
            "0xe000",
            '"' + boot_app0 + '"',
            "0x10000",
            '"$BUILD_DIR/firmware.bin"',
        ]
    )
    env.Execute(cmd)


env.AddPostAction("$BUILD_DIR/firmware.bin", merge_firmware)
