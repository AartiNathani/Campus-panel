import Sidebar from "../components/Sidebar";
import DashboardCards from "../components/DashboardCards";
import StudentTable from "../components/StudentTable";
import StudentForm from "../components/StudentForm";
import { useState } from "react";
import dummyStudents from "../data/dummyStudents";

export default function CampusPanel() {
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [students, setStudents] = useState(dummyStudents);

  const handleAddStudent = (newStudent) => {
    const studentWithId = {
      ...newStudent,
      id: students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1
    };
    setStudents([...students, studentWithId]);
    setShowForm(false);
  };

  const handleEditStudent = (student) => {
    setEditingStudent(student);
  };

  const handleUpdateStudent = (updatedStudent) => {
    setStudents(students.map(s => 
      s.id === editingStudent.id 
        ? { ...updatedStudent, id: editingStudent.id }
        : s
    ));
    setEditingStudent(null);
  };

  const handleStatusChange = (studentId, newStatus) => {
    setStudents(students.map(s => 
      s.id === studentId 
        ? { ...s, status: newStatus }
        : s
    ));
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingStudent(null);
  };

  const allCount = students.length;
  const selectedCount = students.filter(s => s.status === 'selected').length;
  const rejectedCount = students.filter(s => s.status === 'rejected').length;

  return (
    <div className="layout">
      <Sidebar onAddStudent={() => setShowForm(true)} />
      <div className="content">
        <DashboardCards 
          allCount={allCount}
          selectedCount={selectedCount}
          rejectedCount={rejectedCount}
        />
        <StudentTable 
          students={students} 
          onEdit={handleEditStudent}
          onStatusChange={handleStatusChange}
        />
      </div>
      {showForm && (
        <StudentForm 
          onClose={handleCloseForm} 
          onSave={handleAddStudent}
        />
      )}
      {editingStudent && (
        <StudentForm 
          onClose={handleCloseForm} 
          onSave={handleUpdateStudent}
          initialData={editingStudent}
          isEditMode={true}
        />
      )}
    </div>
  );
}