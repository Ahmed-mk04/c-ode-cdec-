"""Runs INSIDE the isolated judge container: compile once, run each test.

It reads one JSON job on stdin and writes one JSON report on stdout. It never
receives expected answers: contestant code shares this container, so verdicts
are decided outside, by evaluate.js.
"""
import json
import os
import resource
import signal
import subprocess
import sys
import tempfile
import time

LINUX = sys.platform.startswith("linux")
TEXT_LIMIT = 16 * 1024
RESULT_LIMIT = 4 * 1024 * 1024


def read_text(path, limit):
    try:
        with open(path, "rb") as handle:
            return handle.read(limit).decode("utf-8", "replace")
    except OSError:
        return None


def limits(cpu_seconds, memory_mb):
    def apply():
        resource.setrlimit(resource.RLIMIT_CPU, (int(cpu_seconds) + 1, int(cpu_seconds) + 2))
        resource.setrlimit(resource.RLIMIT_FSIZE, (8 * 1024 * 1024,) * 2)
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        if LINUX:
            resource.setrlimit(resource.RLIMIT_AS, ((memory_mb + 64) * 1024 * 1024,) * 2)
    return apply


def kill_group(pid):
    try:
        os.killpg(pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def compile_solution(commands, work, timeout):
    for command in commands:
        try:
            done = subprocess.run(command, cwd=work, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                  stderr=subprocess.STDOUT, timeout=timeout)
        except subprocess.TimeoutExpired:
            return "Compilation took too long."
        if done.returncode:
            text = done.stdout.decode("utf-8", "replace").replace(work + "/", "")
            return text[:TEXT_LIMIT] or "Compilation failed."
    return None


def run_test(command, work, text, cpu_seconds, memory_mb):
    paths = {name: os.path.join(work, name) for name in ("in.txt", "result.json", "stdout.txt", "stderr.txt")}
    if os.path.exists(paths["result.json"]):
        os.unlink(paths["result.json"])
    with open(paths["in.txt"], "w", encoding="utf-8", newline="") as handle:
        handle.write(text)
    # Waiting is not computing: a busy judge must not turn into a contestant timeout.
    wall_limit = cpu_seconds * 3 + 1
    timed_out = False
    with open(paths["stdout.txt"], "wb") as out, open(paths["stderr.txt"], "wb") as err:
        started = time.monotonic()
        process = subprocess.Popen(command + [paths["in.txt"], paths["result.json"]], cwd=work,
                                   stdin=subprocess.DEVNULL, stdout=out, stderr=err, start_new_session=True,
                                   preexec_fn=limits(cpu_seconds, memory_mb))
        while True:
            pid, status, usage = os.wait4(process.pid, os.WNOHANG)
            if pid:
                break
            if time.monotonic() - started > wall_limit:
                timed_out = True
                kill_group(process.pid)
                _, status, usage = os.wait4(process.pid, 0)
                break
            time.sleep(0.002)
        kill_group(process.pid)
        process.returncode = 0
    cpu = usage.ru_utime + usage.ru_stime
    memory = usage.ru_maxrss / (1024 if LINUX else 1024 * 1024)
    stderr = read_text(paths["stderr.txt"], TEXT_LIMIT) or ""
    code = os.WEXITSTATUS(status) if os.WIFEXITED(status) else None
    killed_by = os.WTERMSIG(status) if os.WIFSIGNALED(status) else None
    result = read_text(paths["result.json"], RESULT_LIMIT) if code == 0 else None
    if timed_out or cpu > cpu_seconds or killed_by == signal.SIGXCPU:
        outcome = "timeout"
    elif memory > memory_mb or killed_by == signal.SIGKILL or (code != 0 and ("MemoryError" in stderr or "std::bad_alloc" in stderr)):
        outcome = "memory"
    elif code != 0 or result is None:
        outcome = "error"
    else:
        outcome = "ok"
    return {
        "outcome": outcome, "exitCode": code, "signal": signal.Signals(killed_by).name if killed_by else None,
        "duration": round(cpu, 3), "memory": round(memory, 1), "result": result,
        "stdout": read_text(paths["stdout.txt"], TEXT_LIMIT) or "", "stderr": stderr.replace(work + "/", ""),
    }


def main():
    job = json.load(sys.stdin)
    with tempfile.TemporaryDirectory(dir=job.get("workRoot")) as work:
        work = os.path.realpath(work)
        for name, content in job["files"].items():
            with open(os.path.join(work, name), "w", encoding="utf-8", newline="") as handle:
                handle.write(content)
        error = compile_solution(job["compile"], work, job["compileSeconds"])
        report = {"compileError": error, "tests": []}
        for text in [] if error else job["tests"]:
            outcome = run_test(job["run"], work, text, job["cpuSeconds"], job["memoryMb"])
            report["tests"].append(outcome)
            if outcome["outcome"] == "timeout":
                break
        json.dump(report, sys.stdout)


main()
