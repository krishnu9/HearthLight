extends Node


func _ready() -> void:
	SaveService.load_record()
	get_tree().change_scene_to_file.call_deferred("res://scenes/menu.tscn")
