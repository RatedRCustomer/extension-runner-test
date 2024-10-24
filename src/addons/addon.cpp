#include <node_api.h>
#include <iostream>
#include <fstream>
#include <sstream>
#include <unistd.h>

#ifdef _WIN32
#include <windows.h>
#include <psapi.h>
#elif __APPLE__
#include <sys/sysctl.h>
#include <mach/mach.h>
#elif __linux__
#include <sys/sysinfo.h>
#endif

struct ThreadUsage {
    double memoryUsageKB;
    double cpuUsageSeconds;
};

ThreadUsage getThreadUsage(pid_t pid, pid_t tid) {
    ThreadUsage usage = {0.0, 0.0};

#ifdef _WIN32
    HANDLE hProcess = GetCurrentProcess();
    PROCESS_MEMORY_COUNTERS pmc;
    FILETIME creationTime, exitTime, kernelTime, userTime;

    if (GetProcessMemoryInfo(hProcess, &pmc, sizeof(pmc))) {
        SIZE_T memoryUsed = pmc.WorkingSetSize;
        usage.memoryUsageKB = memoryUsed / 1024.0;
    }

    if (GetProcessTimes(hProcess, &creationTime, &exitTime, &kernelTime, &userTime)) {
        ULARGE_INTEGER uKernelTime, uUserTime;
        uKernelTime.LowPart = kernelTime.dwLowDateTime;
        uKernelTime.HighPart = kernelTime.dwHighDateTime;
        uUserTime.LowPart = userTime.dwLowDateTime;
        uUserTime.HighPart = userTime.dwHighDateTime;

        unsigned long long cpuTime = (uKernelTime.QuadPart + uUserTime.QuadPart) / 10000;
        usage.cpuUsageSeconds = cpuTime / 1000.0;
    }

    CloseHandle(hProcess);

#elif __APPLE__
    mach_task_basic_info info;
    mach_msg_type_number_t infoCount = MACH_TASK_BASIC_INFO_COUNT;
    if (task_info(mach_task_self(), MACH_TASK_BASIC_INFO, (task_info_t)&info, &infoCount) == KERN_SUCCESS) {
        usage.memoryUsageKB = info.resident_size / 1024.0;
    }

    int mib[2] = {CTL_HW, HW_AVAILCPU};
    int numCPU;
    size_t len = sizeof(numCPU);
    sysctl(mib, 2, &numCPU, &len, NULL, 0);

    usage.cpuUsageSeconds = numCPU; // Пример, можно адаптировать

#elif __linux__
    std::string stat_file = "/proc/" + std::to_string(pid) + "/task/" + std::to_string(tid) + "/stat";
    std::ifstream file(stat_file);

    if (!file.is_open()) {
        return usage;
    }

    std::string line;
    std::getline(file, line);
    file.close();

    std::istringstream ss(line);
    std::string token;
    int i = 1;
    long utime, stime, rss;

    while (ss >> token) {
        if (i == 14) utime = std::stol(token);
        if (i == 15) stime = std::stol(token);
        if (i == 24) rss = std::stol(token);
        ++i;
    }

    long clock_ticks = sysconf(_SC_CLK_TCK);
    usage.cpuUsageSeconds = (utime + stime) / static_cast<double>(clock_ticks);
    long page_size = sysconf(_SC_PAGESIZE);
    usage.memoryUsageKB = rss * page_size / 1024.0;

#endif
    return usage;
}

napi_value MonitorThread(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value argv[2];
    napi_status status;

    // Получаем аргументы
    status = napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
    if (status != napi_ok) return nullptr;

    // Проверка аргументов
    napi_valuetype arg0_type, arg1_type;
    napi_typeof(env, argv[0], &arg0_type);
    napi_typeof(env, argv[1], &arg1_type);

    if (arg0_type != napi_number || arg1_type != napi_number) {
        napi_throw_type_error(env, nullptr, "Expected two arguments (pid and tid)");
        return nullptr;
    }

    // Извлечение PID и TID
    int32_t pid, tid;
    napi_get_value_int32(env, argv[0], &pid);
    napi_get_value_int32(env, argv[1], &tid);

    // Получаем информацию о потоке
    ThreadUsage usage = getThreadUsage(pid, tid);

    // Создаем объект JavaScript для возврата
    napi_value result;
    status = napi_create_object(env, &result);
    if (status != napi_ok) return nullptr;

    // Устанавливаем использование памяти
    napi_value memoryUsage;
    napi_create_double(env, usage.memoryUsageKB, &memoryUsage);
    napi_set_named_property(env, result, "memoryUsageKB", memoryUsage);

    // Устанавливаем использование CPU
    napi_value cpuUsage;
    napi_create_double(env, usage.cpuUsageSeconds, &cpuUsage);
    napi_set_named_property(env, result, "cpuUsageSeconds", cpuUsage);

    return result;
}

napi_value Init(napi_env env, napi_value exports) {
    napi_value fn;
    napi_create_function(env, nullptr, 0, MonitorThread, nullptr, &fn);
    napi_set_named_property(env, exports, "monitorThread", fn);
    return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)
