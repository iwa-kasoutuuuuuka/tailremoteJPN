#pragma once
#include <windows.h>
#include <cstdint>
#include <mutex>
#include <string_view>

namespace tv {
class Input {
public:
    using InputSink = void (*)(void* ctx, UINT count, const INPUT* events);

    explicit Input(RECT bounds, InputSink sink = nullptr, void* sinkCtx = nullptr)
        : bounds_(bounds), sink_(sink), sinkCtx_(sinkCtx) { refreshVirtualMetrics(); }
    void setBounds(RECT bounds) { std::lock_guard lock(mutex_); bounds_ = bounds; refreshVirtualMetrics(); }
    void receive(std::string_view message);
    void receiveBinary(const uint8_t* data, size_t len);
    void release();
private:
    void refreshVirtualMetrics() {
        vx_ = GetSystemMetrics(SM_XVIRTUALSCREEN);
        vy_ = GetSystemMetrics(SM_YVIRTUALSCREEN);
        vw_ = GetSystemMetrics(SM_CXVIRTUALSCREEN);
        vh_ = GetSystemMetrics(SM_CYVIRTUALSCREEN);
    }
    LONG normX(double norm) const;
    LONG normY(double norm) const;
    void sendInputs(UINT count, INPUT* events);
    void mouse(DWORD flags, LONG x = 0, LONG y = 0, DWORD data = 0);
    void mouseButton(uint8_t button, bool down);
    void sendKey(uint8_t encoded, bool up);
    void handleKey(std::string_view code, bool down);

    RECT bounds_;
    int vx_ = 0;
    int vy_ = 0;
    int vw_ = 1920;
    int vh_ = 1080;
    InputSink sink_ = nullptr;
    void* sinkCtx_ = nullptr;
    std::mutex mutex_;
    uint64_t keys_[4]{};
    uint8_t buttons_ = 0;
    uint32_t lastPointerSeq_ = 0;
    bool hasPointerSeq_ = false;
};
}
