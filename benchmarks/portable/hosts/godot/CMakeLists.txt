cmake_minimum_required(VERSION 3.22)
project(pose_replay LANGUAGES CXX)

# Build only the bindings used by the adapter. The sampler catches allocation errors.
set(GODOTCPP_API_VERSION "4.8" CACHE STRING "")
set(GODOTCPP_DISABLE_EXCEPTIONS OFF CACHE BOOL "")
set(GODOTCPP_BUILD_PROFILE "${CMAKE_CURRENT_BINARY_DIR}/profile.json" CACHE PATH "")
file(CONFIGURE OUTPUT "${GODOTCPP_BUILD_PROFILE}" CONTENT [[{"enabled_classes":["Node3D","OS","Engine","SceneTree"]}]])
add_subdirectory("${GODOT_CPP}" godot-cpp)

add_library(pose SHARED adapter.cpp "${POSE_SKILL}/scripts/pose.cpp")
target_include_directories(pose PRIVATE "${POSE_SKILL}/scripts")
target_compile_features(pose PRIVATE cxx_std_20)
target_link_libraries(pose PRIVATE godot-cpp)
set_target_properties(pose PROPERTIES CXX_VISIBILITY_PRESET hidden
    LIBRARY_OUTPUT_DIRECTORY "$<1:${CMAKE_CURRENT_BINARY_DIR}/bin>")
