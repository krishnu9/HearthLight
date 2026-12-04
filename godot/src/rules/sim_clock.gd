class_name SimClock
extends RefCounted

## Pure fixed-step accumulator for the in-run simulation.
##
## The caller scales wall-clock delta by pause/speed before feeding it. A paused
## or modal-blocked frame feeds 0.0, so no game time accumulates. This class has
## no scene, autoload, or data dependency and never reaches into presentation.

const DEFAULT_STEP_SECONDS: float = 1.0 / 60.0
const DEFAULT_MAX_STEPS: int = 8
const _STEP_EPSILON: float = 1.0e-9

var _step_size: float = DEFAULT_STEP_SECONDS
var _max_steps: int = DEFAULT_MAX_STEPS
var _accumulator: float = 0.0
var _last_steps: int = 0
var _last_dropped: float = 0.0
var _total_dropped: float = 0.0


func _init(step_seconds: float = DEFAULT_STEP_SECONDS, max_steps: int = DEFAULT_MAX_STEPS) -> void:
	configure(step_seconds, max_steps)


## Set the fixed step and per-frame catch-up cap, then clear all accumulated time.
func configure(step_seconds: float = DEFAULT_STEP_SECONDS, max_steps: int = DEFAULT_MAX_STEPS) -> void:
	_step_size = step_seconds if step_seconds > 0.0 else DEFAULT_STEP_SECONDS
	_max_steps = maxi(max_steps, 1)
	reset()


## Clear the accumulator and both dropped-time reports.
func reset() -> void:
	_accumulator = 0.0
	_last_steps = 0
	_last_dropped = 0.0
	_total_dropped = 0.0


## Feed one frame of already speed-scaled game time. Returns the number of whole
## fixed steps to run now. Time beyond the catch-up clamp is dropped and exposed
## through dropped_time()/total_dropped_time().
func feed(scaled_delta: float) -> int:
	_last_steps = 0
	_last_dropped = 0.0
	if scaled_delta <= 0.0:
		return 0
	_accumulator += scaled_delta
	var whole := floori((_accumulator / _step_size) + _STEP_EPSILON)
	if whole > _max_steps:
		var excess := whole - _max_steps
		var dropped := float(excess) * _step_size
		_accumulator = maxf(_accumulator - dropped, 0.0)
		_last_dropped = dropped
		_total_dropped += dropped
		whole = _max_steps
	_accumulator = maxf(_accumulator - float(whole) * _step_size, 0.0)
	_last_steps = whole
	return whole


## Configured fixed step in seconds.
func step_size() -> float:
	return _step_size


## Maximum steps one feed() will return before dropping the excess.
func max_steps() -> int:
	return _max_steps


## Time carried into the next feed, always below one step after feed().
func accumulator() -> float:
	return _accumulator


## Whole steps returned by the most recent feed().
func last_step_count() -> int:
	return _last_steps


## Time dropped by the catch-up clamp on the most recent feed().
func dropped_time() -> float:
	return _last_dropped


## Time dropped by the catch-up clamp since the last reset().
func total_dropped_time() -> float:
	return _total_dropped
