import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environment/environment';
import { TranslatePipe } from '../../../shared/i18n/translate.pipe';
@Component({selector:'app-student-profile',standalone:true,imports:[CommonModule,RouterLink,FormsModule,TranslatePipe],templateUrl:'./student-profile.component.html',styleUrls:['./student-profile.component.css']})
export class StudentProfileComponent implements OnInit {
  private http=inject(HttpClient); private route=inject(ActivatedRoute);
  student:any;error='';passwordMessage='';saving=false;
  editing=false;
  passwordSectionOpen=false;
  showNewPassword=false;
  showConfirmPassword=false;
  profileForm={fullName:'',email:'',phone:''};
  passwordForm={newPassword:'',confirmPassword:''};
  get passwordsMatch():boolean {
    const {newPassword,confirmPassword}=this.passwordForm;
    return !newPassword&&!confirmPassword || !!newPassword&&newPassword.length>=6&&newPassword===confirmPassword;
  }
  toggleStatus(){this.saving=true;this.http.patch<any>(environment.apiUrl+'/admin/students/'+this.student._id+'/status',{isActive:this.student.isActive===false}).subscribe({next:r=>{this.student.isActive=r.data.isActive;this.saving=false;},error:e=>{this.error=e.error?.message||'Unable to update account.';this.saving=false;}});}
  toggleBlock(){this.saving=true;this.http.patch<any>(environment.apiUrl+'/admin/students/'+this.student._id+'/block',{isBlocked:this.student.isBlocked!==true}).subscribe({next:r=>{this.student.isBlocked=r.data.isBlocked;this.saving=false;},error:e=>{this.error=e.error?.message||'Unable to update account block.';this.saving=false;}});}
  openPasswordSection(){this.error='';this.passwordMessage='';this.passwordForm={newPassword:'',confirmPassword:''};this.showNewPassword=false;this.showConfirmPassword=false;this.passwordSectionOpen=true;}
  closePasswordSection(){this.passwordSectionOpen=false;this.passwordForm={newPassword:'',confirmPassword:''};this.showNewPassword=false;this.showConfirmPassword=false;this.error='';}
  startEditing(){this.error='';this.closePasswordSection();this.profileForm={fullName:this.student.fullName||'',email:this.student.email||'',phone:this.student.phone||''};this.editing=true;}
  cancelEditing(){this.editing=false;this.error='';}
  saveDetails(){if(!this.student||this.saving)return;this.saving=true;this.error='';const {fullName,email,phone}=this.profileForm;this.http.patch<any>(environment.apiUrl+'/admin/students/'+this.student._id+'/profile',{fullName,email,phone}).subscribe({next:r=>{this.student={...this.student,...r.data};this.editing=false;this.saving=false;},error:e=>{this.error=e.error?.message||'Unable to update student details.';this.saving=false;}});}
  resetPassword(){if(!this.student||this.saving)return;if(!this.passwordsMatch){this.error='Enter matching passwords with at least 6 characters.';return;}this.saving=true;this.error='';this.passwordMessage='';const {newPassword,confirmPassword}=this.passwordForm;this.http.patch<any>(environment.apiUrl+'/admin/students/'+this.student._id+'/profile',{fullName:this.student.fullName,email:this.student.email,phone:this.student.phone,newPassword,confirmPassword}).subscribe({next:r=>{this.student={...this.student,...r.data};this.closePasswordSection();this.passwordMessage='Student password updated successfully.';this.saving=false;},error:e=>{this.error=e.error?.message||'Unable to update student password.';this.saving=false;}});}
  ngOnInit(){this.http.get<any>(`${environment.apiUrl}/admin/students/${this.route.snapshot.paramMap.get('id')}`).subscribe({next:r=>this.student=r.data,error:e=>this.error=e.error?.message||'Unable to load profile.'});}
}
